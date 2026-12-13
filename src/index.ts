// SPDX-License-Identifier: MIT
// ES module entry, also the IIFE entry (exposed as window.UserReactions).
// Importing registers <user-reactions> in browsers; in Node it only exposes sendFeedback.

import { define } from './element.js';

export { sendFeedback, ReactionsError, MAX_COMMENT, VERSION } from './client.js';
export type { ErrorCode, FeedbackPayload, FeedbackType, ImpressionPayload, Meta, SendFeedbackOptions } from './client.js';
export { UserReactionsElement, TAG, setStrings } from './element.js';
export type { Strings } from './strings.js';
export type { RatedDetail, CommentedDetail, DismissedDetail, ErrorDetail } from './element.js';

define();
