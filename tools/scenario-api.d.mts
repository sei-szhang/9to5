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
