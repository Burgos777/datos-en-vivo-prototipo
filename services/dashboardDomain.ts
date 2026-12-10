export type DashboardRow = {
  captured_at: string;
  total_turns?: number;
  served?: number;
  abandoned?: number;
  wait_seconds?: number;
  service_seconds?: number;
  service?: string;
  units?: { name?: string };
};

/** Formatea los tiempos del tablero sin depender de funciones globales. */
export class TimeFormatter {
  public toClock(totalSeconds: number): string {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.floor(totalSeconds % 60);
    return [hours, minutes, seconds].map(value => String(value).padStart(2, '0')).join(':');
  }
}

/** Agrupa los registros de Supabase por minuto, media hora o hora. */
export class LiveDataAggregator {
  public constructor(private readonly formatter = new TimeFormatter()) {}

  public aggregate(rows: DashboardRow[], granularity: string): Record<string, unknown>[] {
    const buckets = new Map<string, Record<string, number | string>>();

    rows.forEach(row => {
      const date = new Date(row.captured_at);
      const minute = date.getHours() * 60 + date.getMinutes();
      const bucket = granularity === 'hour'
        ? Math.floor(minute / 60) * 60
        : granularity === '30min' ? Math.floor(minute / 30) * 30 : minute;
      const key = this.formatter.toClock(bucket * 60).slice(0, 5);
      const current = buckets.get(key) || {
        Hora_Minuto: key,
        Atendidos: 0,
        Abandonos: 0,
        TurnosConEspera: 0,
        Total_Turnos: 0,
        waitWeighted: 0,
        serviceWeighted: 0,
      };
      const total = Number(row.total_turns || 0);
      const served = Number(row.served || 0);
      current.Atendidos = Number(current.Atendidos) + served;
      current.Abandonos = Number(current.Abandonos) + Number(row.abandoned || 0);
      current.TurnosConEspera = Number(current.TurnosConEspera) + total;
      current.Total_Turnos = Number(current.Total_Turnos) + total;
      current.waitWeighted = Number(current.waitWeighted) + Number(row.wait_seconds || 0) * total;
      current.serviceWeighted = Number(current.serviceWeighted) + Number(row.service_seconds || 0) * served;
      buckets.set(key, current);
    });

    return [...buckets.values()]
      .sort((a, b) => String(a.Hora_Minuto).localeCompare(String(b.Hora_Minuto)))
      .map(row => ({
        Hora_Minuto: row.Hora_Minuto,
        Atendidos: row.Atendidos,
        Abandonos: row.Abandonos,
        TurnosConEspera: row.TurnosConEspera,
        Segundos_Espera: Math.round(Number(row.waitWeighted) / Math.max(Number(row.TurnosConEspera), 1)),
        Segundos_Servicio: Math.round(Number(row.serviceWeighted) / Math.max(Number(row.Atendidos), 1)),
        Total_Turnos: row.Total_Turnos,
      }));
  }
}

/** Encapsula los cálculos del tablero y sus rankings. */
export class DashboardMetricsService {
  public constructor(
    private readonly aggregator = new LiveDataAggregator(),
    private readonly formatter = new TimeFormatter(),
  ) {}

  public aggregate(rows: DashboardRow[], granularity: string): Record<string, unknown>[] {
    return this.aggregator.aggregate(rows, granularity);
  }

  public buildGlobals(rows: DashboardRow[], unitNames: string[], serviceNames: string[]): Record<string, unknown> {
    const total = this.sum(rows, 'total_turns');
    const served = this.sum(rows, 'served');
    const abandoned = this.sum(rows, 'abandoned');
    const avgWait = this.weightedAverage(rows, 'wait_seconds', 'total_turns');
    const avgService = this.weightedAverage(rows, 'service_seconds', 'served');
    const unitRows = unitNames.map(name => this.buildRankingRow(rows.filter(row => row.units?.name === name), name, 'Oficina'));
    const serviceRows = serviceNames.map(name => this.buildRankingRow(rows.filter(row => row.service === name), name, 'Servicio'));
    const sortBy = (key: string) => (a: Record<string, unknown>, b: Record<string, unknown>) => Number(b[key] || 0) - Number(a[key] || 0);
    const waitingByUnit = unitRows.map(row => ({
      UnitName: row.Oficina,
      CurrentlyWaiting: Math.max(0, Number(row.TotalVolumen) - Number(row.TotalAbandonos) - Math.round(Number(row.TotalVolumen) * Number(row.PorcentajeEnObjetivo) / 100)),
      MaxWaitingTime: this.formatter.toClock(Number(row.AvgEspera)),
      MaxServiceTime: this.formatter.toClock(Number(row.AvgServicio)),
      AgentsSignedIn: 0,
      AgentsInService: 0,
      AgentsIdle: 0,
      AgentsInBackOffice: 0,
      AgentsInReception: 0,
    }));

    return {
      Global_TotalTurnos: total,
      Global_Atendidos: served,
      Global_Abandonados: abandoned,
      Global_AvgEsperaSeg: Math.round(avgWait),
      Global_AvgAtencionSeg: Math.round(avgService),
      Global_AvgWaitingTimeWarning: 480,
      Global_AvgWaitingTimeCritical: 720,
      Global_AvgServiceTimeWarning: 480,
      Global_AvgServiceTimeCritical: 720,
      Global_PorcentajeEsperaEnObjetivo: total ? (served / total) * 100 : 0,
      CurrentlyWaiting: waitingByUnit.reduce((sum, row) => sum + row.CurrentlyWaiting, 0),
      CurrentlyInService: 0,
      MaxWaitingTime: this.formatter.toClock(Math.max(...unitRows.map(row => Number(row.AvgEspera)), 0)),
      MaxServiceTime: this.formatter.toClock(Math.max(...unitRows.map(row => Number(row.AvgServicio)), 0)),
      AgentsSignedIn: 0,
      AgentsIdle: 0,
      AgentsInBackOffice: 0,
      AgentsInService: 0,
      AgentsInReception: 0,
      WaitingByUnit: waitingByUnit,
      Top_Unidades_Espera: [...unitRows].sort(sortBy('AvgEspera')),
      Top_Unidades_Servicio: [...unitRows].sort(sortBy('AvgServicio')),
      Top_Unidades_Volumen: [...unitRows].sort(sortBy('TotalVolumen')),
      Top_Unidades_Abandonos: [...unitRows].sort(sortBy('TotalAbandonos')),
      Top_Servicios_Espera: [...serviceRows].sort(sortBy('AvgEspera')),
      Top_Servicios_Servicio: [...serviceRows].sort(sortBy('AvgServicio')),
      Top_Servicios_Volumen: [...serviceRows].sort(sortBy('TotalVolumen')),
      Top_Servicios_Abandonos: [...serviceRows].sort(sortBy('TotalAbandonos')),
    };
  }

  private sum(rows: DashboardRow[], field: keyof DashboardRow): number {
    return rows.reduce((total, row) => total + Number(row[field] || 0), 0);
  }

  private weightedAverage(rows: DashboardRow[], valueField: keyof DashboardRow, weightField: keyof DashboardRow): number {
    const weight = this.sum(rows, weightField);
    return rows.reduce((total, row) => total + Number(row[valueField] || 0) * Number(row[weightField] || 0), 0) / Math.max(weight, 1);
  }

  private buildRankingRow(rows: DashboardRow[], name: string, nameField: 'Oficina' | 'Servicio'): Record<string, unknown> {
    const volume = this.sum(rows, 'total_turns');
    const served = this.sum(rows, 'served');
    return {
      [nameField]: name,
      AvgEspera: Math.round(this.weightedAverage(rows, 'wait_seconds', 'total_turns')),
      AvgServicio: Math.round(this.weightedAverage(rows, 'service_seconds', 'served')),
      TotalVolumen: volume,
      TotalAbandonos: this.sum(rows, 'abandoned'),
      PorcentajeEnObjetivo: Math.max(0, Math.round((served / Math.max(volume, 1)) * 100)),
      WaitingTimeStandard: 420,
      WaitingTimeWarning: 480,
      WaitingTimeCritical: 720,
      ServiceTimeWarning: 480,
      ServiceTimeCritical: 720,
    };
  }
}
