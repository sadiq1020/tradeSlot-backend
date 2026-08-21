export interface ISetWorkAreaPayload {
  date: string; // format: "YYYY-MM-DD"
  areaLabel: string;
}

export interface IWorkAreaResponse {
  id: string;
  traderId: string;
  date: Date | string;
  areaLabel: string;
  createdAt: Date;
  updatedAt: Date;
}
