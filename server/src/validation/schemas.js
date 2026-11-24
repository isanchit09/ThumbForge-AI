import { z } from 'zod';
import {
  ASPECT_RATIO_IDS,
  HEX_COLOR_PATTERN,
  LIMITS,
  PALETTE_IDS,
  RESOLUTION_IDS,
  STYLE_IDS,
} from '../../../shared/catalog.js';
import { isEmail } from '../middleware/validate.js';

export const signupSchema = z
  .object({
    name: z
      .string({ message: 'Please tell us your name.' })
      .min(2, 'Your name needs at least 2 characters.')
      .max(60, 'Keep your name under 60 characters.'),
    email: z
      .string({ message: 'An email address is required.' })
      .max(254, 'That email address is too long.')
      .refine((value) => isEmail(value.trim()), 'Enter a valid email address.'),
    password: z
      .string({ message: 'A password is required.' })
      .min(8, 'Use at least 8 characters for your password.')
      .max(128, 'Keep your password under 128 characters.'),
    confirmPassword: z.string().optional(),
  })
  .refine((data) => data.confirmPassword === undefined || data.confirmPassword === data.password, {
    path: ['confirmPassword'],
    message: 'Both passwords need to match.',
  });

export const loginSchema = z.object({
  email: z
    .string({ message: 'An email address is required.' })
    .refine((value) => isEmail(value.trim()), 'Enter a valid email address.'),
  password: z.string({ message: 'A password is required.' }).min(1, 'Enter your password.'),
});

const queryNumber = (label, fallback, min, max) =>
  z.preprocess(
    (value) => (value === undefined || value === '' ? fallback : Number(value)),
    z
      .number({ message: `${label} must be a number.` })
      .int(`${label} must be a whole number.`)
      .min(min, `${label} must be at least ${min}.`)
      .max(max, `${label} cannot exceed ${max}.`),
  );

export const paginationSchema = z.object({
  page: queryNumber('Page', 1, 1, 10_000),
  limit: queryNumber('Limit', 24, 1, 60),
});

export const generateSchema = z.object({
  title: z
    .string({ message: 'A thumbnail title is required.' })
    .min(LIMITS.titleMin, `Titles need at least ${LIMITS.titleMin} characters.`)
    .max(LIMITS.titleMax, `Keep titles under ${LIMITS.titleMax} characters.`),
  prompt: z
    .string({ message: 'Describe the thumbnail you want.' })
    .min(LIMITS.promptMin, `Add at least ${LIMITS.promptMin} characters of direction.`)
    .max(LIMITS.promptMax, `Keep the direction under ${LIMITS.promptMax} characters.`),
  aspectRatio: z.enum(ASPECT_RATIO_IDS, { message: 'Choose a supported aspect ratio.' }),
  palette: z.enum(PALETTE_IDS, { message: 'Choose a supported colour palette.' }),
  style: z.enum(STYLE_IDS, { message: 'Choose a supported visual style.' }),
  resolution: z.enum(RESOLUTION_IDS, { message: 'Choose a supported resolution.' }).optional(),
  niche: z.string().trim().max(60, 'Keep the niche under 60 characters.').optional(),
  customColors: z
    .object({
      primary: z.string().trim().regex(HEX_COLOR_PATTERN, 'Use a hex colour such as #FF5A1F.'),
      accent: z.string().trim().regex(HEX_COLOR_PATTERN, 'Use a hex colour such as #FFD166.'),
    })
    .optional(),
});
