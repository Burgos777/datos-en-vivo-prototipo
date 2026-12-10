import { describe, expect, it } from 'vitest';
import { DashboardMetricsService, LiveDataAggregator, TimeFormatter, type DashboardRow } from '../services/dashboardDomain';

const rows: DashboardRow[] = [
  {
    captured_at: '2026-12-10T13:00:00Z',
    total_turns: 10,
    served: 8,
    abandoned: 1,
    wait_seconds: 300,
    service_seconds: 400,
    service: 'Soporte',
    units: { name: 'Bogota' },
  },
  {
    captured_at: '2026-12-10T13:05:00Z',
    total_turns: 5,
    served: 4,
    abandoned: 0,
    wait_seconds: 600,
    service_seconds: 500,
    service: 'Caja',
    units: { name: 'Bogota' },
  },
];

describe('TimeFormatter', () => {
  it('convierte segundos a formato HH:MM:SS', () => {
    expect(new TimeFormatter().toClock(3661)).toBe('01:01:01');
  });
});

describe('LiveDataAggregator', () => {
  it('agrupa registros y calcula promedios ponderados', () => {
    const result = new LiveDataAggregator().aggregate(rows, 'minute');

    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({
      Atendidos: 8,
      Abandonos: 1,
      Total_Turnos: 10,
      Segundos_Espera: 300,
      Segundos_Servicio: 400,
    });
  });
});

describe('DashboardMetricsService', () => {
  it('calcula los indicadores globales y los rankings', () => {
    const globals = new DashboardMetricsService().buildGlobals(rows, ['Bogota'], ['Soporte', 'Caja']);

    expect(globals.Global_TotalTurnos).toBe(15);
    expect(globals.Global_Atendidos).toBe(12);
    expect(globals.Global_Abandonados).toBe(1);
    expect(globals.Global_AvgEsperaSeg).toBe(400);
    expect(globals.Global_AvgAtencionSeg).toBe(433);
    expect(globals.Top_Unidades_Volumen).toEqual(expect.arrayContaining([
      expect.objectContaining({ Oficina: 'Bogota', TotalVolumen: 15 }),
    ]));
  });
});
