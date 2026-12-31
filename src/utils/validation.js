import { z } from 'zod';

export const PAKISTAN_PHONE_REGEX = /^\+923\d{9}$/;

export const phoneSchema = z
  .string()
  .trim()
  .min(1, 'Phone number is required')
  .regex(PAKISTAN_PHONE_REGEX, 'Use format +923XXXXXXXXX (e.g. +923001234567)');

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Za-z]/, 'Include at least one letter')
  .regex(/\d/, 'Include at least one number');

export const addressSchema = z.object({
  houseNo: z
    .string()
    .trim()
    .min(1, 'House number is required')
    .max(60, 'House number is too long'),
  street: z
    .string()
    .trim()
    .min(1, 'Street is required')
    .max(120, 'Street is too long'),
  phase: z.coerce
    .number({ invalid_type_error: 'Please select a DHA Phase (1–4)' })
    .int()
    .min(1, 'Select DHA Phase 1–4')
    .max(4, 'Select DHA Phase 1–4'),
  landmark: z.string().trim().max(120, 'Landmark is too long').optional().default(''),
});

export const signupSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(80, 'Name must be at most 80 characters'),
    phone: phoneSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    address: addressSchema,
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export const loginSchema = z.object({
  phone: phoneSchema,
  password: z.string().min(1, 'Password is required'),
});

export const customerProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(80, 'Name must be at most 80 characters'),
  address: addressSchema,
});

export const basicProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(80, 'Name must be at most 80 characters'),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordSchema,
    confirmNewPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    path: ['confirmNewPassword'],
    message: 'New passwords do not match',
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    path: ['newPassword'],
    message: 'New password must be different from current password',
  });

export const createRiderSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(80, 'Name must be at most 80 characters'),
    phone: phoneSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Please confirm password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export const adminResetPasswordSchema = z
  .object({
    newPassword: passwordSchema,
    confirmNewPassword: z.string().min(1, 'Please confirm the new password'),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    path: ['confirmNewPassword'],
    message: 'Passwords do not match',
  });

export const serviceFormSchema = z.object({
  itemName: z
    .string()
    .trim()
    .min(2, 'Item name must be at least 2 characters')
    .max(80, 'Item name must be at most 80 characters'),
  serviceType: z.enum(['washing', 'ironing', 'wash_and_iron', 'dry_clean'], {
    errorMap: () => ({ message: 'Please select a valid service type' }),
  }),
  category: z.enum(['men', 'women', 'kids', 'household'], {
    errorMap: () => ({ message: 'Please select a valid category' }),
  }),
  pricePerPiece: z
    .union([z.string(), z.number()])
    .transform((val) => String(val).trim())
    .refine((val) => val.length > 0, 'Price per piece is required')
    .refine((val) => !val.startsWith('-'), 'Price cannot be negative')
    .refine((val) => !val.includes('.'), 'Price must be a whole PKR amount (no decimals)')
    .refine((val) => /^\d+$/.test(val), 'Enter a valid whole PKR amount')
    .transform((val) => Number(val))
    .refine((num) => Number.isInteger(num) && num >= 1, 'Price must be at least Rs. 1')
    .refine((num) => num <= 100000, 'Price cannot exceed Rs. 100,000'),
  imageUrl: z
    .string()
    .trim()
    .max(500, 'Image URL is too long')
    .refine((val) => {
      if (!val) return true;
      if (val.includes('..')) return false;
      if (val.startsWith('/api/uploads/') || val.startsWith('/images/')) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    }, 'Upload an image or enter a valid http/https image URL')
    .optional()
    .default(''),
  isActive: z.boolean().optional().default(true),
});

export const orderPickupSchema = z.object({
  pickupDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Please select a valid pickup date'),
  timeSlot: z.enum(['9-12', '12-3', '3-6'], {
    errorMap: () => ({ message: 'Please select an available pickup time slot' }),
  }),
  address: addressSchema,
  contactPhone: phoneSchema,
  instructions: z
    .string()
    .trim()
    .max(300, 'Special instructions cannot exceed 300 characters')
    .optional()
    .default(''),
});
