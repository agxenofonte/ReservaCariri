interface StatusBadgeProps {
  status: string
}

const styles: Record<string, string> = {
  confirmado: 'bg-green-100 text-green-700',
  pendente: 'bg-amber-100 text-amber-700',
  cancelado: 'bg-red-100 text-red-700',
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
        styles[status] || 'bg-gray-100 text-gray-600'
      }`}
    >
      {status}
    </span>
  )
}
