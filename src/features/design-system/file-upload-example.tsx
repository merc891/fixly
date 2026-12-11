import { useState } from 'react'

import { FileUpload, type FileAttachment } from '@/components/ui/file-upload'

export function FileUploadExample() {
  const [files, setFiles] = useState<FileAttachment[]>(() => [
    { id: 'example-complete', file: new File([new Uint8Array(94 * 1024)], 'пример.png', { type: 'image/png' }) },
    {
      id: 'example-uploading',
      file: new File([new Uint8Array(120 * 1024)], 'скриншот.jpg', { type: 'image/jpeg' }),
      progress: 50,
    },
  ])

  return (
    <div className="catalog-example max-w-md">
      <FileUpload files={files} onChange={setFiles} />
    </div>
  )
}
