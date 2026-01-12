interface QRCodeProps {
  value: string
  size?: number
  className?: string
}

export default function QRCode({
  value,
  size = 200,
  className = '',
}: QRCodeProps) {
  // Placeholder QR code - in production, use a QR code library like qrcode.react
  return (
    <div
      className={`bg-white dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600 rounded-lg p-4 flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <div className="text-center">
        <div className="text-4xl mb-2">📱</div>
        <div className="text-xs text-gray-500 dark:text-gray-400 font-mono break-all">
          {value}
        </div>
        <div className="text-xs text-gray-400 dark:text-gray-500 mt-2">
          QR Code
        </div>
      </div>
    </div>
  )
}

