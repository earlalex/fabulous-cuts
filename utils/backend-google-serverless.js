// utils/backend-google-serverless.js

/**
 * Uploads a transcript or communication log to Google Drive from Cloudflare Pages Environment:
 * [Site Name] / Communication Logs / YYYY / MM /
 */
export async function uploadCommunicationLogToDrive(token, siteName, fileName, content) {
  if (!token) {
    console.error('[Drive Upload Error]: Google access token not provided');
    return null;
  }

  try {
    // 1. Search or create the Root siteName folder (constrained to 'root' in parents)
    let folderId = null;
    const searchUrl = `https://www.googleapis.com/drive/v3/files?q=name='${encodeURIComponent(siteName)}' and 'root' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
    const searchRes = await fetch(searchUrl, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const searchData = await searchRes.json();

    if (searchData.files && searchData.files.length > 0) {
      folderId = searchData.files[0].id;
    } else {
      const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: siteName,
          mimeType: 'application/vnd.google-apps.folder'
        })
      });
      const folderData = await createRes.json();
      folderId = folderData.id;
    }

    // 2. Search or create "Communication Logs" child folder
    let logsFolderId = null;
    const logsSearchUrl = `https://www.googleapis.com/drive/v3/files?q=name='Communication Logs' and '${folderId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
    const logsSearchRes = await fetch(logsSearchUrl, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const logsSearchData = await logsSearchRes.json();

    if (logsSearchData.files && logsSearchData.files.length > 0) {
      logsFolderId = logsSearchData.files[0].id;
    } else {
      const createLogsRes = await fetch('https://www.googleapis.com/drive/v3/files', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: 'Communication Logs',
          mimeType: 'application/vnd.google-apps.folder',
          parents: [folderId]
        })
      });
      const logsFolderData = await createLogsRes.json();
      logsFolderId = logsFolderData.id;
    }

    // 3. Search or create "YYYY" year child folder
    const year = String(new Date().getFullYear());
    let yearFolderId = null;
    const yearSearchUrl = `https://www.googleapis.com/drive/v3/files?q=name='${year}' and '${logsFolderId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
    const yearSearchRes = await fetch(yearSearchUrl, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const yearSearchData = await yearSearchRes.json();

    if (yearSearchData.files && yearSearchData.files.length > 0) {
      yearFolderId = yearSearchData.files[0].id;
    } else {
      const createYearRes = await fetch('https://www.googleapis.com/drive/v3/files', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: year,
          mimeType: 'application/vnd.google-apps.folder',
          parents: [logsFolderId]
        })
      });
      const yearFolderData = await createYearRes.json();
      yearFolderId = yearFolderData.id;
    }

    // 4. Search or create "MM" month child folder
    const month = String(new Date().getMonth() + 1).padStart(2, '0');
    let monthFolderId = null;
    const monthSearchUrl = `https://www.googleapis.com/drive/v3/files?q=name='${month}' and '${yearFolderId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
    const monthSearchRes = await fetch(monthSearchUrl, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const monthSearchData = await monthSearchRes.json();

    if (monthSearchData.files && monthSearchData.files.length > 0) {
      monthFolderId = monthSearchData.files[0].id;
    } else {
      const createMonthRes = await fetch('https://www.googleapis.com/drive/v3/files', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: month,
          mimeType: 'application/vnd.google-apps.folder',
          parents: [yearFolderId]
        })
      });
      const monthFolderData = await createMonthRes.json();
      monthFolderId = monthFolderData.id;
    }

    // 5. Check if file already exists in monthFolderId with name fileName to deduplicate/overwrite
    const existingFileUrl = `https://www.googleapis.com/drive/v3/files?q=name='${encodeURIComponent(fileName)}' and '${monthFolderId}' in parents and trashed=false`;
    const existingFileRes = await fetch(existingFileUrl, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const existingFileData = await existingFileRes.json().catch(() => ({}));

    if (existingFileData.files && existingFileData.files.length > 0) {
      const existingFileId = existingFileData.files[0].id;
      const patchRes = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${existingFileId}?uploadType=media`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': fileName.endsWith('.md') ? 'text/markdown' : 'application/json'
        },
        body: content
      });
      if (patchRes.ok) {
        return await patchRes.json().catch(() => ({ id: existingFileId }));
      }
      return null;
    }

    // Upload new transcript file if not existing
    const metadata = {
      name: fileName,
      mimeType: fileName.endsWith('.md') ? 'text/markdown' : 'application/json',
      parents: [monthFolderId]
    };

    const formData = new FormData();
    formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    formData.append('file', new Blob([content], { type: metadata.mimeType }));

    const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: formData
    });

    if (response.ok) {
      const resultData = await response.json().catch(() => null);

      // Post-creation duplicate cleanup check in case of concurrent executions across isolated edge nodes
      try {
        const reCheckRes = await fetch(existingFileUrl, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const reCheckData = await reCheckRes.json().catch(() => ({}));
        if (reCheckData.files && reCheckData.files.length > 1) {
          // Keep first file, delete any concurrent duplicates
          const duplicates = reCheckData.files.slice(1);
          for (const dup of duplicates) {
            await fetch(`https://www.googleapis.com/drive/v3/files/${dup.id}`, {
              method: 'DELETE',
              headers: { 'Authorization': `Bearer ${token}` }
            }).catch(() => {});
          }
        }
      } catch (cleanErr) {}

      return resultData;
    }
    return null;
  } catch (err) {
    console.error('[Drive Upload Error]:', err);
    return null;
  }
}

/**
 * Uploads a report or payment receipt to Google Drive from Cloudflare Pages Environment:
 * [Site Name] / Reports / YYYY / MM /
 */
export async function uploadReportToDrive(token, siteName, fileName, content) {
  if (!token) {
    console.error('[Drive Upload Error]: Google access token not provided');
    return null;
  }

  try {
    // 1. Search or create the Root siteName folder (constrained to 'root' in parents)
    let folderId = null;
    const searchUrl = `https://www.googleapis.com/drive/v3/files?q=name='${encodeURIComponent(siteName)}' and 'root' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
    const searchRes = await fetch(searchUrl, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const searchData = await searchRes.json();

    if (searchData.files && searchData.files.length > 0) {
      folderId = searchData.files[0].id;
    } else {
      const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: siteName,
          mimeType: 'application/vnd.google-apps.folder'
        })
      });
      const folderData = await createRes.json();
      folderId = folderData.id;
    }

    // 2. Search or create "Reports" child folder
    let reportsFolderId = null;
    const reportsSearchUrl = `https://www.googleapis.com/drive/v3/files?q=name='Reports' and '${folderId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
    const reportsSearchRes = await fetch(reportsSearchUrl, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const reportsSearchData = await reportsSearchRes.json();

    if (reportsSearchData.files && reportsSearchData.files.length > 0) {
      reportsFolderId = reportsSearchData.files[0].id;
    } else {
      const createReportsRes = await fetch('https://www.googleapis.com/drive/v3/files', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: 'Reports',
          mimeType: 'application/vnd.google-apps.folder',
          parents: [folderId]
        })
      });
      const reportsFolderData = await createReportsRes.json();
      reportsFolderId = reportsFolderData.id;
    }

    // 3. Search or create "YYYY" year child folder
    const year = String(new Date().getFullYear());
    let yearFolderId = null;
    const yearSearchUrl = `https://www.googleapis.com/drive/v3/files?q=name='${year}' and '${reportsFolderId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
    const yearSearchRes = await fetch(yearSearchUrl, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const yearSearchData = await yearSearchRes.json();

    if (yearSearchData.files && yearSearchData.files.length > 0) {
      yearFolderId = yearSearchData.files[0].id;
    } else {
      const createYearRes = await fetch('https://www.googleapis.com/drive/v3/files', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: year,
          mimeType: 'application/vnd.google-apps.folder',
          parents: [reportsFolderId]
        })
      });
      const yearFolderData = await createYearRes.json();
      yearFolderId = yearFolderData.id;
    }

    // 4. Search or create "MM" month child folder
    const month = String(new Date().getMonth() + 1).padStart(2, '0');
    let monthFolderId = null;
    const monthSearchUrl = `https://www.googleapis.com/drive/v3/files?q=name='${month}' and '${yearFolderId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
    const monthSearchRes = await fetch(monthSearchUrl, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const monthSearchData = await monthSearchRes.json();

    if (monthSearchData.files && monthSearchData.files.length > 0) {
      monthFolderId = monthSearchData.files[0].id;
    } else {
      const createMonthRes = await fetch('https://www.googleapis.com/drive/v3/files', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: month,
          mimeType: 'application/vnd.google-apps.folder',
          parents: [yearFolderId]
        })
      });
      const monthFolderData = await createMonthRes.json();
      monthFolderId = monthFolderData.id;
    }

    // 5. Upload the file
    const metadata = {
      name: fileName,
      mimeType: fileName.endsWith('.html') ? 'text/html' : 'application/json',
      parents: [monthFolderId]
    };

    const formData = new FormData();
    formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    formData.append('file', new Blob([content], { type: metadata.mimeType }));

    const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: formData
    });

    if (response.ok) {
      return await response.json().catch(() => null);
    }
    return null;
  } catch (err) {
    console.error('[Drive Upload Error]:', err);
    return null;
  }
}

/**
 * Creates or updates Google Contacts during communication interactions
 */
export async function syncGoogleContactCommunication({ phone, name, type, timestamp, token }) {
  if (!token || !phone) {
    console.error('[Google Contacts Sync Error]: Missing required parameters for contact sync');
    return false;
  }

  try {
    const searchRes = await fetch(`https://people.googleapis.com/v1/people:searchContacts?query=${encodeURIComponent(phone)}&readMask=names,phoneNumbers,userDefined`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!searchRes.ok) {
      console.error('[Google Contacts Search Error]: HTTP', searchRes.status);
      return false;
    }
    const searchData = await searchRes.json();
    const existingPerson = searchData.results?.[0]?.person;

    if (existingPerson) {
      const resourceName = existingPerson.resourceName;
      const etag = existingPerson.etag;
      const userDefined = existingPerson.userDefined || [];

      // Update interaction fields
      const dateStr = new Date(timestamp).toLocaleString();
      const lastContactIdx = userDefined.findIndex(u => u.key === 'LastInteraction');
      if (lastContactIdx >= 0) {
        userDefined[lastContactIdx].value = `${type.toUpperCase()} on ${dateStr}`;
      } else {
        userDefined.push({ key: 'LastInteraction', value: `${type.toUpperCase()} on ${dateStr}` });
      }

      const updateRes = await fetch(`https://people.googleapis.com/v1/${resourceName}:updateContact?updatePersonFields=userDefined`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ etag, userDefined })
      });
      return updateRes.ok;
    } else {
      // Create new contact
      const contactPayload = {
        names: [{ givenName: name || `Customer (${phone})` }],
        phoneNumbers: [{ value: phone }],
        userDefined: [
          { key: 'UserRole', value: 'Subscriber' },
          { key: 'LastInteraction', value: `${type.toUpperCase()} on ${new Date(timestamp).toLocaleString()}` }
        ]
      };

      const createRes = await fetch('https://people.googleapis.com/v1/people:createContact', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(contactPayload)
      });
      return createRes.ok;
    }
  } catch (err) {
    console.error('[Google Contacts Sync Error]:', err);
    return false;
  }
}

/**
 * Dispatch automated summary email via Gmail API
 */
export async function sendCommunicationSummaryEmail({ toEmail, summary, duration, query, response, token }) {
  if (!token || !toEmail) {
    console.error('[Gmail Send Error]: Missing required parameters for email send');
    return false;
  }

  try {
    const subject = `[AI Telephony Log] Summary: ${summary.substring(0, 50)}...`;
    const messageBody = [
      `AI Telephony Interaction Log`,
      `=============================`,
      `Summary: ${summary}`,
      `Duration/Session: ${duration || 'N/A'}`,
      `User Query: ${query}`,
      `AI Response: ${response}`,
      `Timestamp: ${new Date().toLocaleString()}`,
      `=============================`,
      `Delivered automatically by Foundation System Support.`
    ].join('\r\n');

    const rawEmail = [
      `To: ${toEmail}`,
      `Subject: ${subject}`,
      'Content-Type: text/plain; charset=utf-8',
      '',
      messageBody
    ].join('\r\n');

    const encodedEmail = btoa(unescape(encodeURIComponent(rawEmail)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    const sendRes = await fetch('https://www.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ raw: encodedEmail })
    });
    return sendRes.ok;
  } catch (err) {
    console.error('[Gmail Send Error]:', err);
    return false;
  }
}
