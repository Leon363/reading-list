import { describe, expect, it } from 'vitest';
import { loadEnv } from '../../src/config/env.ts';

describe('loadEnv', () => {
  it('reads the MongoDB URI and the port', () => {
    expect(loadEnv({ MONGODB_URI: 'mongodb://db:27017/books', PORT: '4000' })).toEqual({
      mongodbUri: 'mongodb://db:27017/books',
      port: 4000,
    });
  });

  it('uses port 3000 when PORT is not set', () => {
    expect(loadEnv({ MONGODB_URI: 'mongodb://db:27017/books' }).port).toBe(3000);
  });

  it('fails with the variable name when MONGODB_URI is missing', () => {
    expect(() => loadEnv({})).toThrow(/MONGODB_URI/);
  });

  it('fails with the variable name when MONGODB_URI is empty', () => {
    expect(() => loadEnv({ MONGODB_URI: '   ' })).toThrow(/MONGODB_URI/);
  });

  it('fails when PORT is not a number', () => {
    expect(() => loadEnv({ MONGODB_URI: 'mongodb://db:27017/books', PORT: 'abc' })).toThrow(/PORT/);
  });

  it('fails when PORT is out of range', () => {
    expect(() => loadEnv({ MONGODB_URI: 'mongodb://db:27017/books', PORT: '70000' })).toThrow(
      /PORT/,
    );
  });
});
