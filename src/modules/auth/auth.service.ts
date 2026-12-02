import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { jwtHelpers } from "../../utils/jwtHelpers";
import { passwordHelpers } from "../../utils/passwordHelpers";
import { IUser } from "./auth.interface";

const register = async (payload: Partial<IUser> = {}) => {
  const { name, email, role = "attendee", password } = payload;

  if (!name || !email || !password) {
    throw new AppError(400, "Name, email, and password are required");
  }

  if (role !== "attendee" && role !== "organizer") {
    throw new AppError(400, "Role must be attendee or organizer");
  }

  const existing = await pool.query(`SELECT id FROM users WHERE email = $1`, [email]);
  if (existing.rows.length > 0) {
    throw new AppError(409, "Email already registered");
  }
  const hashedPassword = await passwordHelpers.hashPassword(password);

  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
   VALUES ($1, $2, $3, $4)
   RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashedPassword, role],
  );

  return result.rows[0];
};

const login = async (email?: string, password?: string) => {
  if (!email || !password) {
    throw new AppError(400, "Email and password are required");
  }

  const userExists = await pool.query<IUser>(
    `
        SELECT id, name, email, role, password FROM users WHERE email=$1
        `,
    [email],
  );

  const user = userExists.rows[0];

  if (!user || !(await passwordHelpers.compareHash(password, user.password))) {
    throw new AppError(401, "Invalid email or password");
  }

  const token = jwtHelpers.generateToken({
    id: user.id,
    role: user.role,
  });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const authService = {
  register,
  login
};
