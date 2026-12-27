import { generate } from '../server/handler.js';
export const maxDuration = 60;
export const POST = (req: Request) => generate(req, process.env);
