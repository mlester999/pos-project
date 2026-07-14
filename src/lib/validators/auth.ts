import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email("Enter a valid email address"),
  password: z.string().min(1, "Password is required").min(8, "Password must be at least 8 characters"),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const bootstrapAdminSchema = z.object({
  email: z.string().trim().email("Valid email is required"),
  password: z
    .string()
    .min(12, "Password must be at least 12 characters")
    .max(128, "Password is too long"),
  fullName: z.string().trim().min(1, "Full name is required").max(200),
  bootstrapSecret: z.string().min(16, "Bootstrap secret is required"),
});

export type BootstrapAdminInput = z.infer<typeof bootstrapAdminSchema>;

export const provisionCashierSchema = z.object({
  email: z.string().trim().email("Valid email is required"),
  password: z
    .string()
    .min(12, "Password must be at least 12 characters")
    .max(128, "Password is too long"),
  fullName: z.string().trim().min(1, "Full name is required").max(200),
  bootstrapSecret: z.string().min(16, "Bootstrap secret is required"),
});

export type ProvisionCashierInput = z.infer<typeof provisionCashierSchema>;
