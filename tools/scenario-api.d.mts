/** A scenario folder as the API sends it. */
export interface ApiFolder {
  readonly id: string;
  readonly files: Record<string, unknown>;
  readonly assets: Record<string, string>;
}
/** Absolute path of `content/user/`. */
export const USER_DIR: string;
/** True for the file page (origin "null") and localhost. */
export function originAllowed(origin: string | undefined): boolean;
/** Every folder of a directory with its JSON files and GLB assets. */
export function listFolders(dir?: string, prefix?: string): Promise<ApiFolder[]>;
/** Deletes a scenario folder by plain name; false for any other name. */
export function deleteFolder(name: string, dir?: string): Promise<boolean>;
/** Writes JSON files and GLB assets (base64) into a scenario folder; false for a bad name. */
export function writeFolder(name: string, body: unknown, dir?: string): Promise<boolean>;
/** Handles `/api/...` requests of the local server; true when the request was an API call. */
export function handleApi(
  req: import("node:http").IncomingMessage,
  res: import("node:http").ServerResponse,
  url: URL,
  options?: { readonly dir?: string },
): Promise<boolean>;
