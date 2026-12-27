import { share } from '../server/handler.js';
export const GET = (req: Request) => share(req, process.env);
export const POST = (req: Request) => share(req, process.env);
