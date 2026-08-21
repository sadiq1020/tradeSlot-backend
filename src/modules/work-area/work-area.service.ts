import prisma from '../../lib/prisma.js';
import { AppError } from '../../errors/AppError.js';
import type { ISetWorkAreaPayload, IWorkAreaResponse } from './work-area.interface.js';

// Helper to normalize "YYYY-MM-DD" into a UTC Date object
const parseDateToUTC = (dateStr: string): Date => {
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) {
    throw new AppError('Invalid date format. Use YYYY-MM-DD', 400);
  }
  return new Date(Date.UTC(year, month - 1, day));
};

const setWorkArea = async (
  traderId: string,
  payload: ISetWorkAreaPayload
): Promise<IWorkAreaResponse> => {
  const parsedDate = parseDateToUTC(payload.date);
  const normalizedAreaLabel = payload.areaLabel.trim();

  // Verify trader exists
  const trader = await prisma.trader.findUnique({
    where: { id: traderId },
  });

  if (!trader) {
    throw new AppError('Trader not found', 404);
  }

  // Upsert: updates if work area already exists for this date, or creates new one
  const workArea = await prisma.workArea.upsert({
    where: {
      traderId_date: {
        traderId,
        date: parsedDate,
      },
    },
    update: {
      areaLabel: normalizedAreaLabel,
    },
    create: {
      traderId,
      date: parsedDate,
      areaLabel: normalizedAreaLabel,
    },
  });

  return workArea;
};

const getWorkArea = async (
  traderId: string,
  dateStr: string
): Promise<IWorkAreaResponse | null> => {
  const parsedDate = parseDateToUTC(dateStr);

  const workArea = await prisma.workArea.findUnique({
    where: {
      traderId_date: {
        traderId,
        date: parsedDate,
      },
    },
  });

  return workArea;
};

const getAllWorkAreas = async (traderId: string): Promise<IWorkAreaResponse[]> => {
  const workAreas = await prisma.workArea.findMany({
    where: { traderId },
    orderBy: { date: 'asc' },
  });

  return workAreas;
};

const deleteWorkArea = async (traderId: string, dateStr: string): Promise<void> => {
  const parsedDate = parseDateToUTC(dateStr);

  const existing = await prisma.workArea.findUnique({
    where: {
      traderId_date: {
        traderId,
        date: parsedDate,
      },
    },
  });

  if (!existing) {
    throw new AppError('No work area found for this date', 404);
  }

  await prisma.workArea.delete({
    where: {
      traderId_date: {
        traderId,
        date: parsedDate,
      },
    },
  });
};

export const WorkAreaServices = {
  setWorkArea,
  getWorkArea,
  getAllWorkAreas,
  deleteWorkArea,
};
