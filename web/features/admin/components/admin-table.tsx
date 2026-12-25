import type { ReactNode } from "react";

export function AdminTable({
  headers,
  rows,
  emptyMessage = "No records yet.",
}: {
  headers: string[];
  rows: ReactNode[][];
  emptyMessage?: string;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
      <div className="hidden overflow-x-auto min-[801px]:block">
        <table className="w-full min-w-[720px] border-collapse text-left text-[13px]">
          <thead className="bg-paper">
            <tr>
              {headers.map((header) => (
                <th
                  className="border-b border-line px-4 py-3.5 text-[11px] font-extrabold tracking-[0.07em] text-[#59675e] uppercase"
                  key={header}
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.length ? (
              rows.map((row, index) => (
                <tr className="transition-colors hover:bg-[#fbfcfa]" key={index}>
                  {row.map((cell, cellIndex) => (
                    <td className="px-4 py-3.5 align-middle text-ink" key={cellIndex}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  className="whitespace-normal px-5 py-10 text-center text-sm text-muted"
                  colSpan={headers.length}
                >
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="grid gap-3 p-3 min-[801px]:hidden">
        {rows.length ? (
          rows.map((row, index) => (
            <article
              className="rounded-xl border border-line bg-white p-4"
              key={index}
            >
              <div className="mb-3 border-b border-line pb-3">
                <p className="m-0 text-[11px] font-bold tracking-wide text-muted uppercase">
                  {headers[0]}
                </p>
                <div className="mt-1 break-words font-bold text-ink">
                  {row[0]}
                </div>
              </div>
              <dl className="m-0 grid gap-2.5">
                {headers.slice(1).map((header, cellIndex) => (
                  <div
                    className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-start gap-3 text-sm"
                    key={header}
                  >
                    <dt className="text-muted">{header}</dt>
                    <dd className="m-0 break-words text-right font-medium text-ink">
                      {row[cellIndex + 1]}
                    </dd>
                  </div>
                ))}
              </dl>
            </article>
          ))
        ) : (
          <p className="m-0 px-3 py-8 text-center text-sm text-muted">
            {emptyMessage}
          </p>
        )}
      </div>
    </div>
  );
}
