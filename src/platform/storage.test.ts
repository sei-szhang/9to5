import { storageContract } from "../../test/helpers/storage-contract";
import { MemoryStorage } from "./storage-memory";

storageContract("MemoryStorage", () => new MemoryStorage());
