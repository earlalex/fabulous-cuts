// core/validator.js
import {
  __Protect__,
  compileSchema,
  validateBoundary,
  createBoundary,
  compileValidator,
  literal,
  oneOf,
  arrayOf,
  optional,
  nullable,
  discriminatedUnion,
  lazy,
  refine,
  pattern,
  range,
  minLength,
  maxLength,
  email,
} from './protect.js';

export {
  compileSchema,
  validateBoundary,
  createBoundary,
  compileValidator,
  literal,
  oneOf,
  arrayOf,
  optional,
  nullable,
  discriminatedUnion,
  lazy,
  refine,
  pattern,
  range,
  minLength,
  maxLength,
  email,
};

export class ValidationError extends Error {
  constructor(message, path = '') {
    super(path ? `[Validation Error at '${path}']: ${message}` : `[Validation Error]: ${message}`);
    this.name = 'ValidationError';
    this.path = path;
  }
}

/**
 * Primitive type assertion helpers
 */
export const Type = Object.freeze({
  string: (val) => typeof val === 'string',
  number: (val) => typeof val === 'number' && !Number.isNaN(val),
  boolean: (val) => typeof val === 'boolean',
  object: (val) => typeof val === 'object' && val !== null && !Array.isArray(val),
  literal: (expectedValue) => (val) => val === expectedValue,
  array: (itemCheckFn) => {
    if (Array.isArray(itemCheckFn)) {
      return true;
    }
    return (val) => {
      if (!Array.isArray(val)) return false;
      if (typeof itemCheckFn !== 'function') return true;
      return val.every((item) => itemCheckFn(item));
    };
  },
  function: (val) => typeof val === 'function',
  optional: (checkFn) => (val) => {
    if (typeof checkFn !== 'function') return true;
    return val === undefined || val === null || checkFn(val);
  }
});

/**
 * ProtectJS-hardened Schema Validator singleton.
 */
export const Validator = __Protect__(false, class Validator {
  constructor() {
    this.__strictMode = true;
    this.__Interface__ = {
      validateSchema: {
        __boundary: true,
        __params: ['object', 'any', 'string?'],
        __return: 'boolean',
      },
      assert: {
        __boundary: true,
        __params: ['boolean', 'string', 'string?'],
        __return: 'boolean',
      },
    };
  }

  /**
   * Validates an object against a target schema.
   * Uses `for...in` to avoid tuple allocations on hot validation paths.
   */
  validateSchema(schema, data, parentPath = '') {
    if (!Type.object(data)) {
      throw new ValidationError('Expected an object payload', parentPath);
    }

    for (const key in schema) {
      if (!Object.prototype.hasOwnProperty.call(schema, key)) continue;
      const typeCheck = schema[key];
      const value = data[key];

      if (typeof typeCheck === 'function') {
        if (!typeCheck(value)) {
          const currentPath = parentPath ? `${parentPath}.${key}` : key;
          throw new ValidationError(
            `Invalid or missing type for field "${key}". Received: ${typeof value}`,
            currentPath
          );
        }
      } else if (Type.object(typeCheck)) {
        const currentPath = parentPath ? `${parentPath}.${key}` : key;
        if (value === undefined || value === null) {
          throw new ValidationError(
            `Missing required object field "${key}".`,
            currentPath
          );
        }
        this.validateSchema(typeCheck, value, currentPath);
      }
    }
    return true;
  }

  assert(condition, message, path = '') {
    if (!condition) {
      throw new ValidationError(message, path);
    }
    return true;
  }
});

export const validator = new Validator();

export function validateSchema(schema, data, parentPath = '') {
  return validator.validateSchema(schema, data, parentPath);
}
