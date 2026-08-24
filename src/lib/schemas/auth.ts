import { z } from "zod";
import { UUIDSchema } from "./common";
import { UserRoleEnum } from "./enums";

/**
 * Petición de login con credenciales
 */
export const LoginRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .email({ message: "Formato de correo electrónico inválido" })
    .max(254, { message: "El correo no puede exceder 254 caracteres" }),
  password: z
    .string()
    .min(6, { message: "La contraseña debe tener al menos 6 caracteres" })
    .max(100, { message: "La contraseña no puede exceder 100 caracteres" }),
});

export type LoginRequest = z.infer<typeof LoginRequestSchema>;

/**
 * Perfil público del usuario en el sistema
 */
export const UserProfileSchema = z.object({
  id: UUIDSchema,
  storeId: UUIDSchema,
  email: z.string().email(),
  fullName: z.string().min(1).max(150),
  role: UserRoleEnum,
  isActive: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type UserProfile = z.infer<typeof UserProfileSchema>;

/**
 * Actualización de perfil
 */
export const UpdateProfileSchema = z.object({
  fullName: z.string().min(1).max(150).optional(),
  isActive: z.boolean().optional(),
});

export type UpdateProfile = z.infer<typeof UpdateProfileSchema>;

/**
 * Respuesta de sesión de autenticación exitosa
 */
export const AuthSessionResponseSchema = z.object({
  user: UserProfileSchema,
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresAt: z.number().int().positive(),
});

export type AuthSessionResponse = z.infer<typeof AuthSessionResponseSchema>;
