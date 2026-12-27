import type { Draw } from "./objectStyle";
import { NurseObject } from "./ObjectNurse";
import { ScientistObject } from "./ObjectScientist";
import { BuilderObject } from "./ObjectBuilder";
import { ElectricianObject } from "./ObjectElectrician";
import { ChefObject } from "./ObjectChef";
import { WaiterObject } from "./ObjectWaiter";
import { InterviewObject } from "./ObjectInterview";
import { UsersObject } from "./ObjectUsers";
import { TeacherObject } from "./ObjectTeacher";
import { DeveloperObject } from "./ObjectDeveloper";
import { EngineerObject } from "./ObjectEngineer";
import { WarehouseObject } from "./ObjectWarehouse";
import { DriverObject } from "./ObjectDriver";

/**
 * Jobs, told by their tools: no people. Each scene is the workplace of one job and the tools do the work themselves
 * (the spanner turns, the pan tosses, the chalk writes). Every loop is continuous, so it runs as long as its scene.
 */
export const JOB_OBJECTS: Record<string, Draw> = {
  developer: DeveloperObject,
  nurse: NurseObject,
  chef: ChefObject,
  electrician: ElectricianObject,
  engineer: EngineerObject,
  builder: BuilderObject,
  driver: DriverObject,
  scientist: ScientistObject,
  teacher: TeacherObject,
  warehouse: WarehouseObject,
  waiter: WaiterObject,
  interview: InterviewObject,
  users: UsersObject,
};
