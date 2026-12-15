// functions/api/imagen.js
import { verifyAdminRequest } from '../../utils/backend-auth.js';

// Simple in-memory rate limiting map for Cloudflare Worker isolate instance
const ipRateLimitMap = new Map();
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 10; // Max 10 requests per IP per minute

export async function onRequestPost(context) {
  try {
    const clientIp = context.request.headers.get('cf-connecting-ip') ||
                     context.request.headers.get('x-forwarded-for') ||
                     'unknown-client';

    // 1. Enforce simple rate limiting per client IP with map pruning & size bounding
    const now = Date.now();

    // Periodically prune expired entries to prevent memory leak in worker isolate
    if (ipRateLimitMap.size > 50) {
      for (const [ip, record] of ipRateLimitMap.entries()) {
        if (now > record.resetTime) {
          ipRateLimitMap.delete(ip);
        }
      }
    }
    // Hard bound map capacity
    if (ipRateLimitMap.size > 1000) {
      ipRateLimitMap.clear();
    }

    const clientUsage = ipRateLimitMap.get(clientIp) || { count: 0, resetTime: now + RATE_LIMIT_WINDOW_MS };
    if (now > clientUsage.resetTime) {
      clientUsage.count = 0;
      clientUsage.resetTime = now + RATE_LIMIT_WINDOW_MS;
    }
    clientUsage.count += 1;
    ipRateLimitMap.set(clientIp, clientUsage);

    if (clientUsage.count > MAX_REQUESTS_PER_WINDOW) {
      return new Response(JSON.stringify({ error: 'Rate limit exceeded. Please wait a minute before making more image generation requests.' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json', 'Retry-After': '60' }
      });
    }

    const { prompt, aspectRatio = '1:1', numberOfImages = 1 } = await context.request.json();

    if (!prompt) {
      return new Response(JSON.stringify({ error: 'Prompt is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Strictly clamp numberOfImages to prevent quota exhaustion attacks
    const sanitizedCount = Math.min(Math.max(1, parseInt(numberOfImages, 10) || 1), 4);

    // Resolve API Key: only burn server GEMINI_API_KEY when caller is authorized admin/editor
    const authCheck = await verifyAdminRequest(context.request, context.env, { allowEditor: true, allowDevLocalhost: true });
    const apiKey = authCheck.authorized ? (context.env.GEMINI_API_KEY || context.env.GOOGLE_GENAI_API_KEY) : null;

    if (!apiKey) {
      console.warn("[Imagen API]: Unauthenticated request or missing GEMINI_API_KEY in Cloudflare environment. Using Unsplash Fallback.");
      return new Response(JSON.stringify({
        success: true,
        fallback: true,
        images: [
          {
            url: getUnsplashFallbackUrl(prompt, aspectRatio)
          }
        ]
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    let base64 = null;
    let mimeType = 'image/png';

    // 1. Primary: Modern Gemini Native Image Generation (:generateContent with IMAGE modality)
    const imageModels = [context.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-image', 'gemini-3.1-flash-lite-image'];
    for (const imageModel of imageModels) {
      if (base64) break;
      try {
        const geminiImgUrl = `https://generativelanguage.googleapis.com/v1beta/models/${imageModel}:generateContent?key=${apiKey}`;
        const resp = await fetch(geminiImgUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `Generate an image (${aspectRatio} aspect ratio): ${prompt}` }] }],
            generationConfig: { responseModalities: ['IMAGE'] }
          })
        });

        if (resp.ok) {
          const result = await resp.json();
          const parts = result.candidates?.[0]?.content?.parts || [];
          const imgPart = parts.find((p) => p.inlineData?.data);
          if (imgPart) {
            base64 = imgPart.inlineData.data;
            if (imgPart.inlineData.mimeType) mimeType = imgPart.inlineData.mimeType;
          }
        } else {
          const errText = await resp.text();
          console.warn(`[Imagen API]: ${imageModel} failed (Status: ${resp.status}). Body:`, errText);
        }
      } catch (err) {
        console.warn(`[Imagen API]: ${imageModel} exception:`, err.message);
      }
    }

    // 2. Fallback: Imagen 4 :predict REST API
    if (!base64) {
      try {
        const predictUrl = `https://generativelanguage.googleapis.com/v1beta/models/imagen-4.0-generate-001:predict?key=${apiKey}`;
        const predictBody = {
          instances: [{ prompt }],
          parameters: {
            sampleCount: sanitizedCount,
            aspectRatio: aspectRatio,
            outputMimeType: 'image/jpeg'
          }
        };

        const resp = await fetch(predictUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(predictBody)
        });

        if (resp.ok) {
          const result = await resp.json();
          if (result.predictions && result.predictions[0]) {
            base64 = result.predictions[0].bytesBase64Encoded;
            mimeType = result.predictions[0].mimeType || 'image/jpeg';
          }
        } else {
          const errText = await resp.text();
          console.warn(`[Imagen API]: Imagen 4 predict failed (Status: ${resp.status}). Body:`, errText);
        }
      } catch (err) {
        console.warn("[Imagen API]: Imagen 4 predict exception:", err.message);
      }
    }

    // If both failed (quota exceeded, bad key, etc.), return graceful fallback
    if (!base64) {
      console.warn("[Imagen API]: Both predict and generateImages API calls failed. Returning Unsplash Fallback.");
      return new Response(JSON.stringify({
        success: true,
        fallback: true,
        images: [
          {
            url: getUnsplashFallbackUrl(prompt, aspectRatio)
          }
        ]
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Try to upload the generated image bytes to durable Private Workspace Drive + R2 CDN
    let durableUrl = `data:${mimeType};base64,${base64}`;
    try {
      const { getGoogleDriveAccessToken } = await import('../../utils/firebase-admin-edge.js');
      const {
        resolveDrivePath,
        uploadBytesToDrive,
        buildR2ObjectKey,
        mirrorBytesToR2,
        buildPublicMediaUrl,
        saveMediaAssetRecord
      } = await import('../../utils/drive-storage-edge.js');

      const serviceToken = await getGoogleDriveAccessToken(context.env);
      if (serviceToken) {
        const binaryStr = atob(base64);
        const bytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i);

        const ext = mimeType.includes('png') ? 'png' : 'jpg';
        const fileName = `generated_${Date.now()}.${ext}`;
        const year = String(new Date().getFullYear());
        const segments = ['05_Content_&_Media', 'AI_Generated', year];

        const { folderId, sharedDriveId } = await resolveDrivePath(
          serviceToken,
          context.env,
          segments,
          context.env.SITE_NAME || 'Foundation'
        );
        const uploadedFile = await uploadBytesToDrive(serviceToken, {
          folderId,
          fileName,
          mimeType,
          bytes,
          description: `AI Imagen generated asset (${aspectRatio})`,
          sharedDriveId
        });
        if (uploadedFile && uploadedFile.id) {
          let r2Key = '';
          const candidateKey = buildR2ObjectKey(segments, uploadedFile.id, fileName);
          const mirrored = await mirrorBytesToR2(context.env, {
            r2Key: candidateKey,
            bytes,
            mimeType,
            driveFileId: uploadedFile.id,
            slot: 'ai_generated'
          });
          if (mirrored) r2Key = candidateKey;

          durableUrl = buildPublicMediaUrl({
            env: context.env,
            r2Key,
            driveFileId: uploadedFile.id,
            isPrivate: false
          });

          await saveMediaAssetRecord(context.env, {
            id: uploadedFile.id,
            fileName,
            title: prompt.slice(0, 120),
            mimeType,
            size: bytes.byteLength,
            slot: 'ai_generated',
            status: 'published',
            isPrivate: false,
            folderPath: `${segments.join('/')}/${fileName}`,
            publishedSegments: segments.join('/'),
            r2Key,
            r2Mirrored: mirrored,
            src: durableUrl,
            driveWebViewLink: uploadedFile.webViewLink || `https://drive.google.com/file/d/${uploadedFile.id}/view`,
            uploadedAt: new Date().toISOString()
          });
        }
      }
    } catch (uploadErr) {
      console.warn("[Imagen API]: Failed to upload generated image to Drive/R2 storage, using data URL fallback:", uploadErr.message);
    }

    return new Response(JSON.stringify({
      success: true,
      images: [
        {
          url: durableUrl
        }
      ]
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (err) {
    console.error("[Imagen API Error]:", err);
    return new Response(JSON.stringify({ error: err.message || "Internal Server Error" }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

/**
 * Uploads generated base64 image bytes to Google Drive asset storage
 */
async function uploadImageBytesToDrive(token, siteName, base64Data, mimeType) {
  try {
    // Convert base64 to Uint8Array
    const binaryStr = atob(base64Data);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }

    // 1. Search or create Root siteName folder
    let folderId = null;
    const searchUrl = `https://www.googleapis.com/drive/v3/files?q=name='${encodeURIComponent(siteName)}' and 'root' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
    const searchRes = await fetch(searchUrl, { headers: { 'Authorization': `Bearer ${token}` } });
    const searchData = await searchRes.json();

    if (searchData.files && searchData.files.length > 0) {
      folderId = searchData.files[0].id;
    } else {
      const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: siteName, mimeType: 'application/vnd.google-apps.folder' })
      });
      const folderData = await createRes.json();
      folderId = folderData.id;
    }

    // 2. Search or create "Media Assets" subfolder
    let assetsFolderId = null;
    const assetsSearchUrl = `https://www.googleapis.com/drive/v3/files?q=name='Media Assets' and '${folderId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
    const assetsRes = await fetch(assetsSearchUrl, { headers: { 'Authorization': `Bearer ${token}` } });
    const assetsData = await assetsRes.json();

    if (assetsData.files && assetsData.files.length > 0) {
      assetsFolderId = assetsData.files[0].id;
    } else {
      const createAssetsRes = await fetch('https://www.googleapis.com/drive/v3/files', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Media Assets', mimeType: 'application/vnd.google-apps.folder', parents: [folderId] })
      });
      const assetsFolderData = await createAssetsRes.json();
      assetsFolderId = assetsFolderData.id;
    }

    // 3. Upload image file
    const ext = mimeType.includes('png') ? 'png' : 'jpg';
    const fileName = `generated_${Date.now()}.${ext}`;
    const metadata = { name: fileName, mimeType: mimeType, parents: [assetsFolderId] };

    const formData = new FormData();
    formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    formData.append('file', new Blob([bytes], { type: mimeType }));

    const uploadRes = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: formData
    });

    const fileData = await uploadRes.json();

    // 4. Make file publicly readable for CDN serving
    if (fileData.id) {
      await fetch(`https://www.googleapis.com/drive/v3/files/${fileData.id}/permissions`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'reader', type: 'anyone' })
      }).catch(() => {});
    }

    return fileData;
  } catch (err) {
    console.warn('[Drive Image Upload Error]:', err.message);
    return null;
  }
}

/**
 * Generate a dynamic Unsplash fallback URL based on prompt keywords and aspect ratio
 */
function getUnsplashFallbackUrl(prompt, aspectRatio) {
  const query = encodeURIComponent(prompt.substring(0, 50).replace(/[^a-zA-Z0-9 ]/g, ''));
  if (aspectRatio === '1:1') {
    return `https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80&sig=${Math.floor(Math.random() * 1000)}`;
  } else if (aspectRatio === '16:9') {
    return `https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80&sig=${Math.floor(Math.random() * 1000)}`;
  } else {
    return `https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=800&q=80&sig=${Math.floor(Math.random() * 1000)}`;
  }
}
