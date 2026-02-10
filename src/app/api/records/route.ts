import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

const toRecordResponse = (record: {
  id: number;
  azs: string;
  date: Date;
  place: string | null;
  responsibleName: string | null;
  status: boolean;
}) => ({
  id: record.id,
  azs: record.azs,
  date: record.date.toISOString().slice(0, 10),
  place: record.place ?? '',
  responsibleName: record.responsibleName ?? '',
  status: record.status,
});

export async function GET() {
  const records = await prisma.recordEntry.findMany({
    orderBy: { date: 'asc' },
  });
  return NextResponse.json(records.map(toRecordResponse));
}

export async function POST(request: Request) {
  const body = await request.json();
  const azs = typeof body.azs === 'string' ? body.azs.trim() : '';
  const dateValue = typeof body.date === 'string' ? body.date.trim() : '';
  const place = typeof body.place === 'string' ? body.place.trim() : '';
  const responsibleName =
    typeof body.responsibleName === 'string' ? body.responsibleName.trim() : '';

  if (!azs || !dateValue) {
    return NextResponse.json({ error: 'azs and date are required' }, { status: 400 });
  }

  const parsedDate = new Date(dateValue);
  if (Number.isNaN(parsedDate.getTime())) {
    return NextResponse.json({ error: 'invalid date' }, { status: 400 });
  }

  const record = await prisma.recordEntry.create({
    data: {
      azs,
      date: parsedDate,
      place: place || null,
      responsibleName: responsibleName || null,
      status: false,
    },
  });

  return NextResponse.json(toRecordResponse(record), { status: 201 });
}

export async function DELETE() {
  await prisma.recordEntry.deleteMany();
  return NextResponse.json({ ok: true });
}
