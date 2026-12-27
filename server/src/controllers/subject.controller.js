import { asyncHandler } from '../utils/asyncHandler.js';
import {
  listSubjects,
  createSubject,
  getSubjectById,
  updateSubject,
  deleteSubject,
} from '../services/subject.service.js';

export const getSubjects = asyncHandler(async (req, res) => {
  const subjects = await listSubjects(req.user._id, req.query);
  res.status(200).json({ success: true, data: { subjects } });
});

export const postSubject = asyncHandler(async (req, res) => {
  const subject = await createSubject(req.user._id, req.body);
  res.status(201).json({ success: true, data: { subject } });
});

export const getSubject = asyncHandler(async (req, res) => {
  const subject = await getSubjectById(req.user._id, req.params.id);
  res.status(200).json({ success: true, data: { subject } });
});

export const patchSubject = asyncHandler(async (req, res) => {
  const subject = await updateSubject(req.user._id, req.params.id, req.body);
  res.status(200).json({ success: true, data: { subject } });
});

export const removeSubject = asyncHandler(async (req, res) => {
  await deleteSubject(req.user._id, req.params.id, { force: req.query.force === 'true' });
  res.status(200).json({ success: true, message: 'Subject deleted' });
});
