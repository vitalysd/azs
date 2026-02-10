import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

const parseId = (idValue: string) => {
  const id = Number(idValue);
  return Number.isInteger(id) ? id : null;
};

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  const id = parseId(params.id);
  if (!id) {
    return NextResponse.json({ error: 'invalid id' }, { status: 400 });
  }

  const existing = await prisma.responsible.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: 'not found' }, { status: 404 });
  }

  await prisma.responsible.delete({ where: { id } });
  await prisma.recordEntry.updateMany({
    where: { responsibleName: existing.name },
    data: { responsibleName: null },
  });
  return NextResponse.json({ ok: true });
}
