import * as aiService from '../services/aiService.js';

export function status(req, res) {
  return res.json(aiService.getAiStatus());
}

export async function generateSummary(req, res, next) {
  try {
    const result = await aiService.generateSummary(req.body.resume);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function improveProject(req, res, next) {
  try {
    const { project, targetRole } = req.body;
    const result = await aiService.improveProject(project, targetRole);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function fixGrammar(req, res, next) {
  try {
    const result = await aiService.fixGrammar(req.body.text);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function rewriteProfessional(req, res, next) {
  try {
    const { text, context } = req.body;
    const result = await aiService.rewriteProfessional(text, context);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function analyzeAts(req, res, next) {
  try {
    const { resume, targetRole, jobDescription } = req.body;
    const result = await aiService.analyzeAts(resume, targetRole, jobDescription);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}
