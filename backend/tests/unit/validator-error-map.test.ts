import { describe, expect, it } from 'vitest';
import { BOOK_MESSAGES } from '@reading-list/shared';
import { mapValidatorErrors } from '../../src/errors/validator-error-map.ts';

// BR-14: a request rejected by the contract validator is reported per field in Russian.
// Items have the shape express-openapi-validator produces: { path, message, errorCode }.
function item(path: string, keyword: string, message = `validator says ${keyword}`) {
  return { path, message, errorCode: `${keyword}.openapi.validation` };
}

describe('mapValidatorErrors (BR-14)', () => {
  it.each([
    ['title', 'required', BOOK_MESSAGES.TITLE_REQUIRED],
    ['title', 'pattern', BOOK_MESSAGES.TITLE_REQUIRED],
    ['title', 'type', BOOK_MESSAGES.TITLE_NOT_TEXT],
    ['title', 'maxLength', BOOK_MESSAGES.TITLE_TOO_LONG],
    ['author', 'required', BOOK_MESSAGES.AUTHOR_REQUIRED],
    ['author', 'pattern', BOOK_MESSAGES.AUTHOR_REQUIRED],
    ['author', 'type', BOOK_MESSAGES.AUTHOR_NOT_TEXT],
    ['author', 'maxLength', BOOK_MESSAGES.AUTHOR_TOO_LONG],
  ])('/body/%s with %s → field message', (field, keyword, message) => {
    expect(mapValidatorErrors([item(`/body/${field}`, keyword)])).toEqual([{ field, message }]);
  });

  it('maps an invalid status in the body or the query to the status message', () => {
    expect(mapValidatorErrors([item('/body/status', 'enum')])).toEqual([
      { field: 'status', message: BOOK_MESSAGES.STATUS_INVALID },
    ]);
    expect(mapValidatorErrors([item('/query/status', 'enum')])).toEqual([
      { field: 'status', message: BOOK_MESSAGES.STATUS_INVALID },
    ]);
  });

  it('reports an unknown body field under its own name', () => {
    expect(mapValidatorErrors([item('/body/$where', 'additionalProperties')])).toEqual([
      { field: '$where', message: BOOK_MESSAGES.UNKNOWN_FIELD },
    ]);
  });

  it('maps an invalid id in the path to the id message', () => {
    expect(mapValidatorErrors([item('/params/id', 'pattern')])).toEqual([
      { field: 'id', message: BOOK_MESSAGES.INVALID_ID },
    ]);
  });

  it('keeps one detail per field when the validator reports several errors for it', () => {
    expect(
      mapValidatorErrors([item('/body/title', 'type'), item('/body/title', 'pattern')]),
    ).toEqual([{ field: 'title', message: BOOK_MESSAGES.TITLE_NOT_TEXT }]);
  });

  it('reports errors for several fields together', () => {
    expect(
      mapValidatorErrors([item('/body/title', 'pattern'), item('/body/author', 'required')]),
    ).toEqual([
      { field: 'title', message: BOOK_MESSAGES.TITLE_REQUIRED },
      { field: 'author', message: BOOK_MESSAGES.AUTHOR_REQUIRED },
    ]);
  });

  it('keeps the last path segment and the validator text for an unknown path', () => {
    expect(mapValidatorErrors([item('/query/page', 'minimum', 'must be >= 1')])).toEqual([
      { field: 'page', message: 'must be >= 1' },
    ]);
  });

  it('uses "body" as the field when the whole body is wrong', () => {
    expect(mapValidatorErrors([item('/body', 'type', 'must be object')])).toEqual([
      { field: 'body', message: 'must be object' },
    ]);
  });
});
