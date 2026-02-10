'use client';

import { useEffect, useMemo, useState } from 'react';

interface RecordEntry {
  id: number;
  azs: string;
  date: string;
  place: string;
  responsibleName: string;
  status: boolean;
}

interface Responsible {
  id: number;
  name: string;
}

const defaultResponsibleNames = ['Павел', 'Виталий', 'Данил', 'Сергей'];
const otherOption = 'Другое';

export default function Home() {
  const [data, setData] = useState<RecordEntry[]>([]);
  const [responsibles, setResponsibles] = useState<Responsible[]>([]);
  const [filterName, setFilterName] = useState<string>('');
  const [searchAzs, setSearchAzs] = useState<string>('');
  const [newResponsible, setNewResponsible] = useState<string>('');
  const [removeResponsibleId, setRemoveResponsibleId] = useState<string>('');
  const [newAzs, setNewAzs] = useState<string>('');
  const [newDate, setNewDate] = useState<string>('');
  const [newPlace, setNewPlace] = useState<string>('');
  const [newResponsibleName, setNewResponsibleName] = useState<string>('');
  const [isSeeding, setIsSeeding] = useState<boolean>(false);
  const [hasSeeded, setHasSeeded] = useState<boolean>(false);

  const names = useMemo(() => responsibles.map(item => item.name), [responsibles]);

  const loadRecords = async () => {
    const response = await fetch('/api/records');
    if (!response.ok) {
      return;
    }
    const records: RecordEntry[] = await response.json();
    setData(records);
  };

  const loadResponsibles = async () => {
    const response = await fetch('/api/responsibles');
    if (!response.ok) {
      return;
    }
    const items: Responsible[] = await response.json();
    setResponsibles(items);
  };

  useEffect(() => {
    const loadAll = async () => {
      await Promise.all([loadRecords(), loadResponsibles()]);
    };
    void loadAll();
  }, []);

  useEffect(() => {
    if (hasSeeded || isSeeding || responsibles.length > 0) {
      return;
    }
    const seedDefaults = async () => {
      setIsSeeding(true);
      await Promise.all(
        defaultResponsibleNames.map(name =>
          fetch('/api/responsibles', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name }),
          })
        )
      );
      await loadResponsibles();
      setIsSeeding(false);
      setHasSeeded(true);
    };
    void seedDefaults();
  }, [hasSeeded, isSeeding, responsibles.length]);

  const upsertRecord = (record: RecordEntry) => {
    setData(prev => {
      const exists = prev.some(item => item.id === record.id);
      const next = exists
        ? prev.map(item => (item.id === record.id ? record : item))
        : [...prev, record];
      return next.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    });
  };

  const updateRecord = async (id: number, payload: Partial<RecordEntry>) => {
    const response = await fetch(`/api/records/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      return;
    }
    const updated: RecordEntry = await response.json();
    upsertRecord(updated);
  };

  const toggleStatus = (id: number) => {
    const item = data.find(entry => entry.id === id);
    if (!item) {
      return;
    }
    void updateRecord(id, { status: !item.status });
  };

  const changeName = (id: number, newName: string) => {
    if (newName === otherOption) {
      const item = data.find(entry => entry.id === id);
      if (!item) {
        return;
      }
      if (!item.responsibleName || !names.includes(item.responsibleName)) {
        return;
      }
      void updateRecord(id, { responsibleName: '' });
      return;
    }
    void updateRecord(id, { responsibleName: newName });
  };

  const handleCustomName = (id: number, value: string) => {
    void updateRecord(id, { responsibleName: value });
  };

  const addResponsible = async () => {
    const trimmed = newResponsible.trim();
    if (!trimmed || names.includes(trimmed)) {
      return;
    }
    const response = await fetch('/api/responsibles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: trimmed }),
    });
    if (!response.ok) {
      return;
    }
    const created: Responsible = await response.json();
    setResponsibles(prev =>
      [...prev, created].sort((a, b) => a.name.localeCompare(b.name, 'ru'))
    );
    setNewResponsible('');
  };

  const removeResponsible = async () => {
    if (!removeResponsibleId) {
      return;
    }
    const id = Number(removeResponsibleId);
    if (!Number.isInteger(id)) {
      return;
    }
    const response = await fetch(`/api/responsibles/${id}`, { method: 'DELETE' });
    if (!response.ok) {
      return;
    }
    const removed = responsibles.find(item => item.id === id);
    setResponsibles(prev => prev.filter(item => item.id !== id));
    await loadRecords();
    if (removed && filterName === removed.name) {
      setFilterName('');
    }
    setRemoveResponsibleId('');
  };

  const addRow = async () => {
    if (!newAzs.trim() || !newDate.trim()) {
      return;
    }
    const response = await fetch('/api/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        azs: newAzs.trim(),
        date: newDate.trim(),
        place: newPlace.trim(),
        responsibleName: newResponsibleName.trim(),
      }),
    });
    if (!response.ok) {
      return;
    }
    const created: RecordEntry = await response.json();
    upsertRecord(created);
    setNewAzs('');
    setNewDate('');
    setNewPlace('');
    setNewResponsibleName('');
  };

  const removeRow = async (id: number) => {
    const previous = data;
    setData(prev => prev.filter(item => item.id !== id));
    const response = await fetch(`/api/records/${id}`, { method: 'DELETE' });
    if (!response.ok) {
      setData(previous);
      await loadRecords();
      return;
    }
    await loadRecords();
  };

  const clearAllRows = async () => {
    const confirmed = window.confirm('Удалить все строки? Это действие нельзя отменить.');
    if (!confirmed) {
      return;
    }
    const response = await fetch('/api/records', { method: 'DELETE' });
    if (!response.ok) {
      await loadRecords();
      return;
    }
    setData([]);
  };

  const filteredData = data.filter(item =>
    (filterName ? item.responsibleName === filterName : true) &&
    (searchAzs ? String(item.azs).includes(searchAzs) : true)
  );

  const progress = data.length
    ? ((data.filter(item => item.status).length / data.length) * 100).toFixed(0)
    : '0';

  return (
    <div className="container mx-auto p-4 min-w-[320px]">
      <h1 className="text-2xl font-bold mb-4">График ТО 2026</h1>

      <div className="mb-4 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <select
            value={filterName}
            onChange={e => setFilterName(e.target.value)}
            className="p-2 border rounded bg-black text-white"
          >
            <option value="">Все ответственные</option>
            {names.map(name => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Поиск по номеру АЗС"
            value={searchAzs}
            onChange={e => setSearchAzs(e.target.value)}
            className="p-2 border rounded"
          />
        </div>

        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex flex-1 flex-col sm:flex-row gap-2">
            <input
              type="text"
              placeholder="Добавить ответственного"
              value={newResponsible}
              onChange={e => setNewResponsible(e.target.value)}
              className="p-2 border rounded flex-1"
            />
            <button
              type="button"
              onClick={addResponsible}
              className="px-4 py-2 rounded bg-blue-600 text-white"
            >
              Добавить
            </button>
          </div>
          <div className="flex flex-1 flex-col sm:flex-row gap-2">
            <select
              value={removeResponsibleId}
              onChange={e => setRemoveResponsibleId(e.target.value)}
              className="p-2 border rounded bg-black text-white flex-1"
            >
              <option value="">Удалить ответственного</option>
              {responsibles.map(item => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={removeResponsible}
              className="px-4 py-2 rounded bg-gray-700 text-white"
            >
              Удалить
            </button>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-2">
          <input
            type="text"
            placeholder="АЗС"
            value={newAzs}
            onChange={e => setNewAzs(e.target.value)}
            className="p-2 border rounded"
          />
          <input
            type="date"
            value={newDate}
            onChange={e => setNewDate(e.target.value)}
            className="p-2 border rounded"
          />
          <input
            type="text"
            placeholder="Место"
            value={newPlace}
            onChange={e => setNewPlace(e.target.value)}
            className="p-2 border rounded"
          />
          <select
            value={newResponsibleName}
            onChange={e => setNewResponsibleName(e.target.value)}
            className="p-2 border rounded bg-black text-white"
          >
            <option value="">Ответственный</option>
            {names.map(name => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={addRow}
            className="px-4 py-2 rounded bg-green-600 text-white"
          >
            Добавить АЗС
          </button>
          <button
            type="button"
            onClick={clearAllRows}
            className="px-4 py-2 rounded bg-red-700 text-white"
          >
            Стереть все
          </button>
        </div>
      </div>

      <div className="hidden md:block overflow-x-auto">
        <table className="min-w-full border-collapse border border-gray-300">
          <thead>
            <tr>
              <th className="border p-2">АЗС</th>
              <th className="border p-2">Дата</th>
              <th className="border p-2">Место</th>
              <th className="border p-2">Ответственный</th>
              <th className="border p-2">Статус ТО</th>
              <th className="border p-2">Действия</th>
            </tr>
          </thead>
          <tbody>
            {filteredData.map(item => {
              const selectedValue = names.includes(item.responsibleName)
                ? item.responsibleName
                : otherOption;
              return (
                <tr key={item.id}>
                  <td className="border p-2">{item.azs}</td>
                  <td className="border p-2">{item.date}</td>
                  <td className="border p-2">{item.place}</td>
                  <td className="border p-2">
                    <select
                      value={selectedValue}
                      onChange={e => changeName(item.id, e.target.value)}
                      className="p-1 border rounded bg-black text-white"
                    >
                      {names.map(name => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                      <option value={otherOption}>{otherOption}</option>
                    </select>
                    {selectedValue === otherOption && (
                      <input
                        type="text"
                        value={item.responsibleName}
                        onChange={e => handleCustomName(item.id, e.target.value)}
                        className="ml-2 p-1 border rounded"
                        placeholder="Введите имя"
                      />
                    )}
                  </td>
                  <td className="border p-2 text-center">
                    <button
                      onClick={() => toggleStatus(item.id)}
                      className={`px-4 py-2 rounded text-white ${
                        item.status ? 'bg-green-500' : 'bg-red-500'
                      }`}
                    >
                      {item.status ? 'Готово' : 'Не готово'}
                    </button>
                  </td>
                  <td className="border p-2 text-center">
                    <button
                      type="button"
                      onClick={() => removeRow(item.id)}
                      className="px-3 py-2 rounded bg-gray-800 text-white"
                    >
                      Удалить
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="md:hidden space-y-4">
        {filteredData.map(item => {
          const selectedValue = names.includes(item.responsibleName)
            ? item.responsibleName
            : otherOption;
          return (
            <div key={item.id} className="border p-4 rounded shadow">
              <p>
                <strong>АЗС:</strong> {item.azs}
              </p>
              <p>
                <strong>Дата:</strong> {item.date}
              </p>
              <p>
                <strong>Место:</strong> {item.place}
              </p>
              <p>
                <strong>Ответственный:</strong>
              </p>
              <select
                value={selectedValue}
                onChange={e => changeName(item.id, e.target.value)}
                className="w-full p-2 border rounded mb-2 bg-black text-white"
              >
                {names.map(name => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
                <option value={otherOption}>{otherOption}</option>
              </select>
              {selectedValue === otherOption && (
                <input
                  type="text"
                  value={item.responsibleName}
                  onChange={e => handleCustomName(item.id, e.target.value)}
                  className="w-full p-2 border rounded mb-2"
                  placeholder="Введите имя"
                />
              )}
              <button
                onClick={() => toggleStatus(item.id)}
                className={`w-full py-2 rounded text-white ${
                  item.status ? 'bg-green-500' : 'bg-red-500'
                }`}
              >
                {item.status ? 'Готово' : 'Не готово'}
              </button>
              <button
                type="button"
                onClick={() => removeRow(item.id)}
                className="w-full py-2 rounded text-white bg-gray-800 mt-2"
              >
                Удалить
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
