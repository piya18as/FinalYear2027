
function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color = 'teal'
}) {
  const colors = {
    teal: 'bg-teal-50 text-teal-600',
    blue: 'bg-blue-50 text-blue-600',
    purple: 'bg-purple-50 text-purple-600',
    rose: 'bg-rose-50 text-rose-600',
  }

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition hover:shadow-md">

      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>

          <h3 className="mt-3 text-3xl font-extrabold text-slate-800">
            {value}
          </h3>

          <p className="mt-2 text-xs text-slate-400">
            {description}
          </p>
        </div>

        {Icon && (
          <div className={`rounded-xl p-3 ${colors[color] || colors.teal}`}>
            <Icon size={25} />
          </div>
        )}
      </div>

    </div>
  )
}

export default StatCard
