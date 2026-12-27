import mongoose from 'mongoose';

const topicSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    completed: { type: Boolean, default: false },
  },
  { _id: true }
);

const examSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      default: null,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    examDate: {
      type: Date,
      required: true,
      index: true,
    },
    targetMarks: {
      type: Number,
      min: 0,
      max: 1000,
      default: 100,
    },
    topics: {
      type: [topicSchema],
      default: [],
    },
  },
  { timestamps: true }
);

examSchema.index({ userId: 1, examDate: 1 });

export const Exam = mongoose.model('Exam', examSchema);
