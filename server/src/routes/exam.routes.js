import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { Exam } from '../models/Exam.js';
import { ApiError } from '../utils/ApiError.js';

const router = Router();
router.use(requireAuth);

const examSchema = z.object({
  name: z.string().trim().min(1).max(120),
  subjectId: z.string().nullable().optional(),
  examDate: z.string().datetime(),
  targetMarks: z.coerce.number().min(0).max(1000).optional().default(100),
  topics: z
    .array(z.object({ title: z.string().trim().min(1).max(140), completed: z.boolean().optional() }))
    .max(100)
    .optional()
    .default([]),
});

function formatExam(e) {
  const totalTopics = e.topics.length;
  const completedTopics = e.topics.filter((t) => t.completed).length;
  const progressPercent = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;
  return {
    id: e._id.toString(),
    name: e.name,
    subjectId: e.subjectId ? e.subjectId.toString() : null,
    examDate: e.examDate,
    targetMarks: e.targetMarks,
    topics: e.topics.map((t) => ({
      id: t._id.toString(),
      title: t.title,
      completed: t.completed,
    })),
    totalTopics,
    completedTopics,
    progressPercent,
  };
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const exams = await Exam.find({ userId: req.user._id }).sort({ examDate: 1 }).lean();
    res.status(200).json({ success: true, data: { exams: exams.map(formatExam) } });
  })
);

router.post(
  '/',
  validate(examSchema),
  asyncHandler(async (req, res) => {
    const exam = await Exam.create({
      userId: req.user._id,
      ...req.body,
      examDate: new Date(req.body.examDate),
    });
    res.status(201).json({ success: true, data: { exam: formatExam(exam) } });
  })
);

router.patch(
  '/:id/topics/:topicId/toggle',
  asyncHandler(async (req, res) => {
    const exam = await Exam.findOne({ _id: req.params.id, userId: req.user._id });
    if (!exam) throw new ApiError(404, 'Exam not found');
    const topic = exam.topics.id(req.params.topicId);
    if (!topic) throw new ApiError(404, 'Topic not found');
    topic.completed = !topic.completed;
    await exam.save();
    res.status(200).json({ success: true, data: { exam: formatExam(exam) } });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const result = await Exam.deleteOne({ _id: req.params.id, userId: req.user._id });
    if (result.deletedCount === 0) throw new ApiError(404, 'Exam not found');
    res.status(200).json({ success: true, message: 'Exam deleted' });
  })
);

export default router;
