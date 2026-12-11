import { useEffect, useId, useRef, useState, type Dispatch, type SetStateAction } from 'react'

import { CloseIcon, FixlyIcon } from '@/components/fixly-icon'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { CompletionMark } from '@/components/ui/completion-mark'
import { Field, FieldError, FieldTitle } from '@/components/ui/field'
import { Progress, ProgressValue } from '@/components/ui/progress'
import '@/styles/file-upload.css'

const maxFiles = 20
const maxBytes = 1024 ** 3
const minProgressDuration = 1000
const completedProgressDuration = 150
const fileTypes = ['jpg', 'jpeg', 'png']
const acceptedFiles = fileTypes.map((extension) => `.${extension}`).join(',')
const formats = fileTypes.map((extension) => extension.toUpperCase()).join(', ')
const byteUnits = ['Б', 'КБ', 'МБ', 'ГБ']
const numberFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 })

function formatFileSize(bytes: number) {
  const index = byteUnits.findIndex((_, unit) => bytes < 1024 ** (unit + 1))
  const unit = index < 0 ? byteUnits.length - 1 : index
  return `${numberFormat.format(bytes / 1024 ** unit)}\u00a0${byteUnits[unit]}`
}

function fileExtension(name: string) {
  const dot = name.lastIndexOf('.')
  return dot >= 0 ? name.slice(dot + 1).toLowerCase() : ''
}

type FileUploadItemProps = {
  file: Pick<File, 'name' | 'size'>
  progress?: number
  onRemove: () => void
}

function FileUploadItem({ file, progress, onRemove }: FileUploadItemProps) {
  return (
    <Card size="sm" className="file-upload-item">
      <div className="file-upload-item-row">
        {progress === undefined ? (
          <>
            <CompletionMark />
            <span className="file-upload-item-name" title={file.name}>{file.name}</span>
          </>
        ) : (
          <Progress className="file-upload-progress" aria-label={`Загрузка ${file.name}`} value={progress}>
            <ProgressValue />
          </Progress>
        )}
        <Button type="button" size="icon-xs" variant="ghost" className="file-upload-item-remove"
          aria-label={`${progress === undefined ? 'Удалить' : 'Отменить загрузку'} ${file.name}`} onClick={onRemove}
        >
          <CloseIcon />
        </Button>
        <span className="sr-only" aria-live="polite">{progress === undefined ? 'Прикреплён' : 'Загрузка…'}</span>
      </div>
    </Card>
  )
}

export type FileAttachment = {
  id: string
  file: File
  progress?: number
}

type FileUploadProps = {
  files: FileAttachment[]
  onChange: Dispatch<SetStateAction<FileAttachment[]>>
}

export function FileUpload({ files, onChange }: FileUploadProps) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const browse = useRef<HTMLButtonElement>(null)
  const nextId = useRef(0)
  const readers = useRef(new Map<string, ReadableStreamDefaultReader<Uint8Array>>())
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const hint = `${id}-hint`
  const errorId = `${id}-error`

  useEffect(() => {
    const active = readers.current
    return () => {
      for (const reader of active.values()) void reader.cancel().catch(() => undefined)
      active.clear()
    }
  }, [])

  function remove(attachmentId: string) {
    const reader = readers.current.get(attachmentId)
    readers.current.delete(attachmentId)
    if (reader) void reader.cancel().catch(() => undefined)
    onChange((previous) => previous.filter(({ id }) => id !== attachmentId))
    setError('')
    browse.current?.focus({ preventScroll: true })
  }

  async function prepare(attachment: FileAttachment) {
    const { id: attachmentId, file } = attachment
    const started = performance.now()
    const reader = file.stream().getReader()
    readers.current.set(attachmentId, reader)
    let bytes = 0
    let displayedProgress = 0

    function updateProgress(progress: number) {
      if (!readers.current.has(attachmentId) || progress <= displayedProgress) return
      displayedProgress = progress
      onChange((entries) => entries.map((entry) => entry.id === attachmentId ? { ...entry, progress } : entry))
    }

    // Pace fast local reads without showing progress ahead of the bytes read.
    function advanceProgress(now: number) {
      if (!readers.current.has(attachmentId) || displayedProgress >= 100) return
      const readProgress = file.size ? 100 * bytes / file.size : 100
      const timeProgress = 100 * (now - started) / minProgressDuration
      updateProgress(Math.min(readProgress, timeProgress))
      if (displayedProgress < 100) frame = requestAnimationFrame(advanceProgress)
    }
    let frame = requestAnimationFrame(advanceProgress)

    try {
      while (readers.current.has(attachmentId)) {
        const { done, value } = await reader.read()
        if (done || !readers.current.has(attachmentId)) break
        bytes += value.byteLength
      }
      if (!readers.current.has(attachmentId)) return
      const delay = minProgressDuration - (performance.now() - started)
      if (delay > 0) await new Promise<void>((resolve) => setTimeout(resolve, delay))
      if (!readers.current.has(attachmentId)) return
      updateProgress(100)
      await new Promise<void>((resolve) => setTimeout(resolve, completedProgressDuration))
      if (readers.current.delete(attachmentId)) {
        onChange((entries) => entries.map((entry) => entry.id === attachmentId ? { id: attachmentId, file } : entry))
      }
    } catch {
      if (readers.current.delete(attachmentId)) {
        onChange((entries) => entries.filter((entry) => entry.id !== attachmentId))
        setError(`Не удалось прочитать файл «${file.name}». Выберите его снова.`)
      }
    } finally {
      cancelAnimationFrame(frame)
      reader.releaseLock()
    }
  }

  function add(incoming: FileList) {
    if (!incoming.length) return
    const batch = Array.from(incoming)
    if (batch.some((file) => !fileTypes.includes(fileExtension(file.name)))) {
      setError(`Выберите файлы в формате ${formats}.`)
      return
    }
    const selected = [...files.map(({ file }) => file), ...batch]
    if (selected.length > maxFiles || selected.reduce((bytes, file) => bytes + file.size, 0) > maxBytes) {
      setError(`Можно приложить до ${maxFiles} файлов общим размером до ${formatFileSize(maxBytes)}.`)
      return
    }
    const attachments = batch.map((file) => ({ id: `${id}-${nextId.current++}`, file, progress: 0 }))
    onChange((previous) => [...previous, ...attachments])
    setError('')
    for (const attachment of attachments) void prepare(attachment)
  }

  return (
    <Field data-slot="file-upload" className="gap-(--space-4)" aria-labelledby={`${id}-label`} data-invalid={!!error}>
      <FieldTitle id={`${id}-label`}>Файлы</FieldTitle>
      <div
        className="file-upload-drop"
        data-dragging={dragging}
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes('Files')) return
          event.preventDefault()
          event.dataTransfer.dropEffect = 'copy'
          setDragging(true)
        }}
        onDragLeave={(event) => {
          const next = event.relatedTarget
          if (!(next instanceof Node) || !event.currentTarget.contains(next)) setDragging(false)
        }}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          add(event.dataTransfer.files)
        }}
      >
        <Button ref={browse} type="button" variant="ghost" size="icon-sm" className="file-upload-browse" aria-label="Выберите файлы"
          aria-describedby={error ? `${hint} ${errorId}` : hint} onClick={() => input.current?.click()}
        >
          <FixlyIcon name="file" size="32" />
        </Button>
        <span className="file-upload-instructions">
          <strong>Выберите или перетащите файл</strong>
          <span id={hint}>{formats} · до {maxFiles} файлов</span>
        </span>
        <input
          ref={input}
          hidden
          type="file"
          multiple
          accept={acceptedFiles}
          onChange={(event) => {
            if (event.currentTarget.files) add(event.currentTarget.files)
            event.currentTarget.value = ''
          }}
        />
      </div>
      {error && <FieldError id={errorId}>{error}</FieldError>}
      {files.length > 0 && (
        <ul className="file-upload-list" aria-label="Файлы для прикрепления">
          {files.map(({ id, file, progress }) => (
            <li key={id}>
              <FileUploadItem file={file} progress={progress} onRemove={() => remove(id)} />
            </li>
          ))}
        </ul>
      )}
    </Field>
  )
}
