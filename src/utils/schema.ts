import joi from "joi";

const permitSchema = {
  bodySchema: joi.object({
    name: joi.string().required(),
  }),
};

const roleSchema = {
  bodySchema: joi.object({
    name: joi.string().required(),
    permits: joi
      .array()
      .items(joi.string().regex(/^[0-9a-fA-F]{24}$/))
      .optional(),
  }),

  addPermitSchema: joi.object({
    roleId: joi
      .string()
      .regex(/^[0-9a-fA-F]{24}$/)
      .required(),
    permitId: joi
      .string()
      .regex(/^[0-9a-fA-F]{24}$/)
      .required(),
  }),
};

const VALID_USER_ROLES = [
  "student",
  "admin",
  "coordinator",
  "finance_manager",
  "content_manager",
  "tutor",
  "instructor",
];

const userSchema = {
  bodySchema: joi
    .object({
      name: joi.string().trim().min(1).required(),
      email: joi.string().trim().email().required(),
      phone: joi.string().trim().allow("").max(30).optional(),
      password: joi.string().min(6).required(),
      grade: joi.string().trim().allow("").optional(),
      role: joi.string().valid(...VALID_USER_ROLES).optional(),
      status: joi.string().valid("active", "suspended").optional(),
      avatar: joi.string().allow("").optional(),
    })
    .unknown(true),

  updateSchema: joi
    .object({
      name: joi.string().trim().optional(),
      email: joi.string().trim().email().optional(),
      phone: joi.string().trim().allow("").max(30).optional(),
      password: joi.string().min(6).optional(),
      grade: joi.string().trim().allow("").optional(),
      role: joi.string().valid(...VALID_USER_ROLES).optional(),
      status: joi.string().valid("active", "suspended").optional(),
      avatar: joi.string().allow("").optional(),
    })
    .unknown(true),

  addRoleSchema: joi.object({
    userId: joi
      .string()
      .regex(/^[0-9a-fA-F]{24}$/)
      .required(),
    roleId: joi
      .string()
      .regex(/^[0-9a-fA-F]{24}$/)
      .required(),
  }),

  addPermitSchema: joi.object({
    userId: joi
      .string()
      .regex(/^[0-9a-fA-F]{24}$/)
      .required(),
    permitId: joi
      .string()
      .regex(/^[0-9a-fA-F]{24}$/)
      .required(),
  }),
};

const loginSchema = {
  bodySchema: joi
    .object({
      email: joi.string().trim().email().required(),
      password: joi.string().min(3).required(),
    })
    .unknown(true),
};

const idSchema = joi.object({
  id: joi
    .string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .required(),
});

module.exports = {
  permitSchema,
  roleSchema,
  userSchema,
  loginSchema,
  idSchema,
};

export {
  permitSchema,
  roleSchema,
  userSchema,
  loginSchema,
  idSchema,
};
