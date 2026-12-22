import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
    email: z.string().trim().email('Please enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Include at least one letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const optionalUrl = z
  .string()
  .trim()
  .refine(
    (val) => !val || /^(https?:\/\/)?[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(val),
    'Enter a valid URL (e.g., https://linkedin.com/in/username)'
  );

export const personalInfoSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required'),
  professionalTitle: z.string().trim().max(120).optional().default(''),
  email: z.string().trim().email('Valid email is required'),
  phone: z.string().trim().max(30).optional().default(''),
  location: z.string().trim().max(120).optional().default(''),
  linkedin: optionalUrl.optional().default(''),
  github: optionalUrl.optional().default(''),
  portfolio: optionalUrl.optional().default(''),
  profilePhoto: z.string().optional().default(''),
});
