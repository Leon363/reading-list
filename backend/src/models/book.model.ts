import mongoose, { type InferSchemaType } from 'mongoose';
import { AUTHOR_MAX_LENGTH, BOOK_STATUSES, TITLE_MAX_LENGTH } from '@reading-list/shared';

// data-model.md, Entity: Book. The schema is the last guard for data at rest (research R4);
// the business rules and their messages live in services/book-rules.ts.
const bookSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: TITLE_MAX_LENGTH },
    author: { type: String, required: true, trim: true, maxlength: AUTHOR_MAX_LENGTH },
    status: { type: String, required: true, enum: BOOK_STATUSES, default: 'want_to_read' },
  },
  {
    timestamps: true,
    strict: 'throw',
    versionKey: false,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        delete ret._id;
        return ret;
      },
    },
  },
);

export type BookDocument = InferSchemaType<typeof bookSchema> & { _id: mongoose.Types.ObjectId };

export const BookModel = mongoose.model('Book', bookSchema);
