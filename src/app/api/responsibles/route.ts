import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  const responsibles = await prisma.responsible.findMany({
    orderBy: { name: 'asc' },
  });
  return NextResponse.json(responsibles);
}

export async function POST(request: Request) {
  const body = await request.json();
  const name = typeof body.name === 'string' ? body.name.trim() : '';

  if (!name) {
    return NextResponse.json({ error: 'name is required' }, { status: 400 });
  }

  try {
    const responsible = await prisma.responsible.create({
      data: { name },
    });
    return NextResponse.json(responsible, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'name must be unique' }, { status: 409 });
  }
}
