"use client";

export default function ListingsTab() {
  const mockListings = [
    { id: "1", title: "1,000,000 Gold Coins", category: "Divisas", price: "$12.00", stock: 5, status: "Activa" },
    { id: "2", title: "Cuenta Nivel 80 - Full Gear", category: "Cuentas", price: "$85.00", stock: 1, status: "Activa" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-zinc-900 border border-zinc-800 p-4 rounded-2xl">
        <h2 className="text-sm font-bold text-white">Mis Publicaciones</h2>
        <button className="bg-green-600 hover:bg-green-500 text-white font-bold px-3 py-2 rounded-xl text-xs transition">
          + Crear Nueva
        </button>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-zinc-300 whitespace-nowrap">
            <thead className="text-zinc-400 bg-zinc-950 border-b border-zinc-800">
              <tr>
                <th className="py-2.5 px-3">Título</th>
                <th className="py-2.5 px-3">Categoría</th>
                <th className="py-2.5 px-3">Precio</th>
                <th className="py-2.5 px-3">Stock</th>
                <th className="py-2.5 px-3">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {mockListings.map((item) => (
                <tr key={item.id} className="hover:bg-zinc-800/40">
                  <td className="py-3 px-3 font-semibold text-white">{item.title}</td>
                  <td className="py-3 px-3 text-zinc-400">{item.category}</td>
                  <td className="py-3 px-3 font-mono text-green-400 font-bold">{item.price}</td>
                  <td className="py-3 px-3 text-zinc-300">{item.stock}</td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-950 text-green-400 border border-green-800">
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
