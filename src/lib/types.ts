export type VehicleKind = "van" | "truck";
export type VehicleStatus = "disponible" | "en-campagne" | "bientot";

export interface Vehicle {
  id: string;
  model: string;
  kind: VehicleKind;
  trade: string;
  owner: string;
  city: string;
  kmPerWeek: number;
  surfaceM2: number;
  status: VehicleStatus;
  gps: boolean;
}

export type LatLng = [number, number];

export type ObjectiveType = "trajet" | "stationnement" | "km" | "passages";

export interface Objective {
  id: string;
  type: ObjectiveType;
  label: string;
  detail?: string;
  vehicleId: string;
  target: number;
  done: number;
  unit: string;
}

export interface FleetVehicle {
  vehicleId: string;
  label: string;
  driver: string;
  online: boolean;
  location: string;
  kmToday: number;
  route: LatLng[];
}

export interface TargetZone {
  name: string;
  center: LatLng;
  radiusM: number;
}

export interface Campaign {
  id: string;
  contractRef: string;
  name: string;
  brand: string;
  brandInitials: string;
  reportRecipients: string[];
  start: string;
  end: string;
  weekNumber: number;
  weekCount: number;
  signedAt: string;
  kmThisWeek: number;
  kmLastWeek: number;
  hoursThisWeek: number;
  peakHours: number;
  communesCovered: number;
  communesTargeted: number;
  kmPerDay: { day: string; km: number }[];
  fleet: FleetVehicle[];
  zones: TargetZone[];
  objectives: Objective[];
}

export interface Provider {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  vehicle: { model: string; plate: string; wrappedOn: string; removalOn: string };
  campaignId: string;
  todayObjectives: Objective[];
  weekDone: number;
  weekTotal: number;
  monthObjectivesDone: number;
  monthObjectivesTotal: number;
  nextPayment: string;
  photoDue: string;
  pendingOffer: { brand: string; duration: string; area: string; objectives: string };
}
