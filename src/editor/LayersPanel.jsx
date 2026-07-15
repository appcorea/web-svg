import { useState } from 'react'
import { expandGroupIds } from './model'
import { useT } from '../i18n'

export default function LayersPanel({
  shapes, selIds, setSelIds, updateShape, reorder, onAdd, onDuplicate, onRemove,
}) {
  const { t } = useT()
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
  const [open, setOpen] = useState(true)

  // 위에 그려지는 도형이 목록 상단에 오도록 역순
  const rows = [...shapes].reverse()

  function clickRow(e, id) {
    if (e.shiftKey) {
      const next = selIds.includes(id)
        ? selIds.filter((i) => i !== id)
        : expandGroupIds(shapes, [...selIds, id])
      setSelIds(next)
    } else {
      setSelIds(expandGroupIds(shapes, [id]))
    }
  }

  function commitRename(id) {
    if (editName.trim()) updateShape(id, { name: editName.trim() }, 'rename')
    setEditingId(null)
  }

  return (
    <div className={'layers' + (open ? '' : ' collapsed')}>
      <div className="panel-title clickable" onClick={() => setOpen((v) => !v)}>
        {open ? '▾' : '▸'} {t('레이어 ({n})', { n: shapes.length })}
      </div>
      {!open ? null : (
        <>
      <div className="layer-list">
        {rows.map((s) => (
          <div
            key={s.id}
            className={
              'layer-row' +
              (selIds.includes(s.id) ? ' selected' : '') +
              (s.groupId ? ' grouped' : '')
            }
            onClick={(e) => clickRow(e, s.id)}
            onDoubleClick={() => {
              setEditingId(s.id)
              setEditName(s.name)
            }}
          >
            <button
              className={'mini icon' + (s.visible ? '' : ' off')}
              title={s.visible ? t('숨기기') : t('보이기')}
              onClick={(e) => {
                e.stopPropagation()
                updateShape(s.id, { visible: !s.visible }, 'visible')
              }}
            >
              {s.visible ? '👁' : '·'}
            </button>
            <button
              className={'mini icon' + (s.locked ? '' : ' off')}
              title={s.locked ? t('잠금 해제') : t('잠금')}
              onClick={(e) => {
                e.stopPropagation()
                updateShape(s.id, { locked: !s.locked }, 'lock')
              }}
            >
              {s.locked ? '🔒' : '·'}
            </button>
            {editingId === s.id ? (
              <input
                autoFocus
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onBlur={() => commitRename(s.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitRename(s.id)
                  if (e.key === 'Escape') setEditingId(null)
                }}
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <span className="layer-name">
                {s.groupId ? '⌐ ' : ''}
                {s.name}
              </span>
            )}
            <span className="layer-actions">
              <button className="mini" title={t('위로')} onClick={(e) => { e.stopPropagation(); reorder(s.id, +1) }}>▲</button>
              <button className="mini" title={t('아래로')} onClick={(e) => { e.stopPropagation(); reorder(s.id, -1) }}>▼</button>
            </span>
          </div>
        ))}
        {!rows.length && <p className="muted">{t('도형이 없습니다')}</p>}
      </div>
      <div className="layer-footer">
        <button className="mini" title={t('새 레이어 추가 (선택 위에 기본 사각형)')} onClick={onAdd}>
          {t('＋ 새')}
        </button>
        <button
          className="mini" title={t('선택 레이어 복제 (같은 위치, 바로 위)')}
          onClick={onDuplicate} disabled={!selIds.length}
        >
          {t('⧉ 복제')}
        </button>
        <button
          className="mini danger" title={t('선택 레이어 삭제')}
          onClick={onRemove} disabled={!selIds.length}
        >
          {t('🗑 삭제')}
        </button>
      </div>
        </>
      )}
    </div>
  )
}
