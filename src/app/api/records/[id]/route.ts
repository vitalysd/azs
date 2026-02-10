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

const parseId = (idValue: string) => {
  const id = Number(idValue);
  return Number.isInteger(id) ? id : null;
};

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  const id = parseId(params.id);
  if (!id) {
    return NextResponse.json({ error: 'invalid id' }, { status: 400 });
  }

  const body = await request.json();
  const data: {
    azs?: string;
    date?: Date;
    place?: string | null;
    responsibleName?: string | null;
    status?: boolean;
  } = {};

  if (typeof body.azs === 'string') {
    data.azs = body.azs.trim();
  }
  if (typeof body.date === 'string') {
    const parsedDate = new Date(body.date);
    if (Number.isNaN(parsedDate.getTime())) {
      return NextResponse.json({ error: 'invalid date' }, { status: 400 });
    }
    data.date = parsedDate;
  }
  if (typeof body.place === 'string') {
    const place = body.place.trim();
    data.place = place ? place : null;
  }
  if (typeof body.responsibleName === 'string') {
    const responsibleName = body.responsibleName.trim();
    data.responsibleName = responsibleName ? responsibleName : null;
  }
  if (typeof body.status === 'boolean') {
    data.status = body.status;
  }

  const record = await prisma.recordEntry.update({
    where: { id },
    data,
  });

  return NextResponse.json(toRecordResponse(record));
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  const id = parseId(params.id);
  if (!id) {
    return NextResponse.json({ error: 'invalid id' }, { status: 400 });
  }

  const deleted = await prisma.recordEntry.deleteMany({ where: { id } });
  if (deleted.count === 0) {
    return NextResponse.json({ error: 'not found' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, deleted: deleted.count });
}
