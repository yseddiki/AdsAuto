export type VehicleKind = "van" | "truck" | "car";
export type VehicleStatus = "en-verification" | "disponible" | "en-campagne" | "bientot" | "refuse";

export interface Vehicle {
  id: string;
  /** Code public lisible, ex. V001 */
  code: string;
  model: string;
  kind: VehicleKind;
  trade: string;
  owner: string;
  city: string;
  kmPerWeek: number;
  surfaceM2: number;
  status: VehicleStatus;
  gps: boolean;
  /** Première photo (URL interne), si le prestataire en a envoyé */
  photo: string | null;
}

export type LatLng = [number, number];

export type ObjectiveType = "trajet" | "stationnement" | "km" | "passages";

export interface Objective {
  id: string;
  type: ObjectiveType;
  label: string;
  detail?: string | null;
  /** Code du véhicule */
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
  /** Lundi de la semaine affichée */
  weekStart: string;
  weekNumber: number;
  weekCount: number;
  signedAt: string | null;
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
  /** Campagne de test (« Marque test ») : affichée comme telle, jamais facturée */
  isTest: boolean;
  /** Minutes de suivi interrompu cette semaine (mention seulement : ces km ne sont pas comptés) */
  untrackedMinutes: number;
}

export interface ProviderVehicle {
  id: string;
  code: string;
  model: string;
  plate: string | null;
  status: VehicleStatus;
  gpsOnline: boolean;
  trackingDeviceId: string | null;
  trackingMode: "app" | "boitier" | null;
  lastSeenAt: string | null;
  kmToday: number;
  /** Positions du jour (pour la carte de suivi) */
  routeToday: LatLng[];
}

export interface ProviderContract {
  id: string;
  reference: string;
  status: "a-signer" | "signe" | "refuse" | "annule";
  brand: string;
  signedAt: string | null;
}

export interface Provider {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  vehicles: ProviderVehicle[];
  /** Véhicule actuellement en campagne, s'il y en a un */
  active: {
    vehicle: { model: string; plate: string | null; wrappedOn: string | null; removalOn: string | null; gpsOnline: boolean };
    campaignId: string;
    brand: string;
    photoDue: string | null;
    isTest: boolean;
  } | null;
  todayObjectives: Objective[];
  weekDone: number;
  weekTotal: number;
  monthObjectivesDone: number;
  monthObjectivesTotal: number;
  pendingOffer: { id: string; brand: string; duration: string; area: string; objectives: string; monthlyAmountCents: number | null } | null;
  contracts: ProviderContract[];
}
