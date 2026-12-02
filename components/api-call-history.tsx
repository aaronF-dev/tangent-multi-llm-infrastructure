"use client"

export function ApiCallHistory({ items }: { items: any[] }) {
  return (
    <div className="space-y-4">
      {items.length === 0 ? (
        <div className="p-8 text-center text-dark-gray border-2 border-light-gray rounded-lg">No API calls yet</div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="border-2 border-light-gray rounded-lg p-4 hover:border-safety-orange transition-colors"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-bold text-sm">{item.model}</p>
                  <p className="text-xs text-dark-gray mt-1">{item.platform.toUpperCase()}</p>
                </div>
                <div className="text-right text-xs text-dark-gray">
                  {new Date(item.timestamp?.toDate?.()).toLocaleString()}
                </div>
              </div>
              {item.success && <div className="mt-2 text-xs text-safety-orange">✓ Success</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
