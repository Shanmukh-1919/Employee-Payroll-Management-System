export const downloadCsv = (filename, columns, rows) => {
  const quote = (value) => {
    let text = String(value ?? '')
    if (/^[=+@-]/.test(text)) text = `'${text}`
    return `"${text.replace(/"/g, '""')}"`
  }

  const csv = [columns.map(column => quote(column.label)).join(','),
    ...rows.map(row => columns.map(column => quote(row[column.key])).join(','))]
    .join('\r\n')
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
