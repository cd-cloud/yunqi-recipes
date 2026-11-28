import { useRef, type ChangeEvent } from 'react'
import { BookHeart, Download, FolderArchive, Plus, RotateCcw, Search, Upload, X } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface SiteHeaderProps {
  query: string
  hasBuiltInModifications: boolean
  onQueryChange: (value: string) => void
  onGoHome: () => void
  onOpenAdd: () => void
  onExportBackup: () => void
  onSelectImportFile: (file: File) => void
  onRequestRestoreBuiltIns: () => void
}

export function SiteHeader({
  query,
  hasBuiltInModifications,
  onQueryChange,
  onGoHome,
  onOpenAdd,
  onExportBackup,
  onSelectImportFile,
  onRequestRestoreBuiltIns,
}: SiteHeaderProps) {
  const importInputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) onSelectImportFile(file)
  }

  return (
    <header className="site-header">
      <button type="button" className="brand" onClick={onGoHome} aria-label="运气食谱首页">
        <span className="brand__mark"><BookHeart aria-hidden="true" /></span>
        <span className="brand__text"><strong>运气食谱</strong><small>我的菜谱收藏</small></span>
      </button>
      <div className="header-search">
        <Search aria-hidden="true" />
        <label htmlFor="recipe-search" className="sr-only">搜索菜谱、食材、步骤或心得</label>
        <input
          id="recipe-search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="搜索菜谱、食材、步骤或心得…"
        />
        {query && (
          <button type="button" onClick={() => onQueryChange('')} aria-label="清空搜索">
            <X aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="header-actions">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="button button--quiet header-backup" aria-label="备份与恢复">
              <FolderArchive aria-hidden="true" /><span>备份</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="backup-menu">
            <DropdownMenuLabel>菜谱数据管理</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onExportBackup}>
              <Download aria-hidden="true" />导出备份（JSON）
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => importInputRef.current?.click()}>
              <Upload aria-hidden="true" />导入备份文件…
            </DropdownMenuItem>
            {hasBuiltInModifications && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={onRequestRestoreBuiltIns}>
                  <RotateCcw aria-hidden="true" />恢复默认菜谱…
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        <button type="button" className="button button--primary header-add" onClick={onOpenAdd} aria-label="添加菜谱">
          <Plus aria-hidden="true" /><span>添加菜谱</span>
        </button>
        <input
          ref={importInputRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          onChange={handleFileChange}
          aria-label="选择备份文件"
        />
      </div>
    </header>
  )
}
