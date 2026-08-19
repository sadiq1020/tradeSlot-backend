export class WorkAreaService {
  public static async setWorkArea(traderId: string, date: string, areaLabel: string) {
    return {
      id: 'dummy_work_area_id',
      traderId,
      date,
      areaLabel,
    };
  }

  public static async getWorkArea(traderId: string, date: string) {
    return {
      id: 'dummy_work_area_id',
      traderId,
      date,
      areaLabel: 'London Central',
    };
  }
}
