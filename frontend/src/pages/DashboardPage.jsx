import { CalendarClock, FileWarning, Handshake, TimerReset, UserCheck, AlertTriangle, Clock, ArrowRight } from 'lucide-react'
import { useEffect, useState } from 'react'

import { api } from '../api/client.js'
import { EmptyState } from '../components/EmptyState.jsx'
import { MetricCard } from '../components/MetricCard.jsx'
import { StatusBadge } from '../components/StatusBadge.jsx'

export function DashboardPage({ stats, loading, onNavigate }) {
  const upcoming = stats?.upcoming_expiries || []

  const [keepers, setKeepers] = useState([])
  const [selectedKeeper, setSelectedKeeper] = useState('')
  const [todos, setTodos] = useState({ expiring: [], pending_return: [], overdue_borrowed: [] })
  const [todosLoading, setTodosLoading] = useState(false)

  useEffect(() => {
    api.listKeepers().then(setKeepers).catch(() => {})
  }, [])

  useEffect(() => {
    if (!selectedKeeper) {
      setTodos({ expiring: [], pending_return: [], overdue_borrowed: [] })
      return
    }
    let cancelled = false
    setTodosLoading(true)
    api.keeperTodos(selectedKeeper)
      .then((data) => {
        if (!cancelled) setTodos(data)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setTodosLoading(false)
      })
    return () => { cancelled = true }
  }, [selectedKeeper])

  const totalTodos = todos.expiring.length + todos.pending_return.length + todos.overdue_borrowed.length

  const handleLicenseClick = () => {
    if (onNavigate) onNavigate('licenses')
  }

  const handleBorrowClick = () => {
    if (onNavigate) onNavigate('borrows')
  }

  return (
    <section className="page-stack">
      <div className="page-header">
        <div>
          <p className="eyebrow">Dashboard</p>
          <h1>证照风险工作台</h1>
        </div>
      </div>

      <div className="metrics-grid">
        <MetricCard label="证照总数" value={stats?.total_licenses} />
        <MetricCard label="即将到期" value={stats?.expiring_licenses} tone="warning" />
        <MetricCard label="已到期" value={stats?.expired_licenses} tone="danger" />
        <MetricCard label="逾期未还" value={stats?.overdue_returns} tone="danger" />
      </div>

      <div className="content-grid two-col">
        <div className="panel">
          <div className="panel-title">
            <CalendarClock size={18} />
            <h2>近期到期提醒</h2>
          </div>
          {loading ? (
            <div className="skeleton-list" />
          ) : upcoming.length ? (
            <div className="record-list">
              {upcoming.map((item) => (
                <div className="record-row" key={item.id}>
                  <div>
                    <strong>{item.name}</strong>
                    <span>{item.issuing_authority}</span>
                  </div>
                  <div className="row-right">
                    <StatusBadge status={item.computed_status} />
                    <span>{item.days_until_expiry} 天</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="暂无到期提醒" description="当前证照没有进入提醒窗口。" />
          )}
        </div>

        <div className="panel checklist">
          <div className="panel-title">
            <TimerReset size={18} />
            <h2>日常管理重点</h2>
          </div>
          <div className="task-line">
            <FileWarning size={18} />
            <span>核对即将到期证照并准备续期材料</span>
          </div>
          <div className="task-line">
            <Handshake size={18} />
            <span>跟进借出中证照的预计归还时间</span>
          </div>
          <div className="task-line">
            <CalendarClock size={18} />
            <span>按部门维护保管人和发证机关信息</span>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-title keeper-panel-title">
          <div className="keeper-panel-label">
            <UserCheck size={18} />
            <h2>保管人待办</h2>
          </div>
          <div className="keeper-selector">
            <select
              value={selectedKeeper}
              onChange={(e) => setSelectedKeeper(e.target.value)}
            >
              <option value="">选择保管人</option>
              {keepers.map((k) => (
                <option key={k} value={k}>{k}</option>
              ))}
            </select>
          </div>
        </div>

        {!selectedKeeper ? (
          <EmptyState title="请选择保管人" description="选择保管人后，将展示与其相关的待办事项。" />
        ) : todosLoading ? (
          <div className="skeleton-list" />
        ) : totalTodos === 0 ? (
          <EmptyState title="暂无待办事项" description={`保管人「${selectedKeeper}」当前没有需要处理的待办。`} />
        ) : (
          <div className="todo-grid three-col">
            <div className="todo-column">
              <div className="todo-column-header todo-warning">
                <Clock size={16} />
                <span>即将到期</span>
                <strong>{todos.expiring.length}</strong>
              </div>
              <div className="todo-list">
                {todos.expiring.map((item) => (
                  <div
                    className="todo-item todo-clickable"
                    key={item.id}
                    onClick={handleLicenseClick}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="todo-item-main">
                      <strong>{item.name}</strong>
                      <span>{item.license_no}</span>
                    </div>
                    <div className="todo-item-meta">
                      <StatusBadge status={item.computed_status} />
                      <span>{item.days_until_expiry}天</span>
                    </div>
                    <ArrowRight size={14} className="todo-arrow" />
                  </div>
                ))}
              </div>
            </div>

            <div className="todo-column">
              <div className="todo-column-header todo-info">
                <Handshake size={16} />
                <span>待归还</span>
                <strong>{todos.pending_return.length}</strong>
              </div>
              <div className="todo-list">
                {todos.pending_return.map((item) => (
                  <div
                    className="todo-item todo-clickable"
                    key={item.id}
                    onClick={handleBorrowClick}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="todo-item-main">
                      <strong>{item.license_name}</strong>
                      <span>{item.borrower} 借用</span>
                    </div>
                    <div className="todo-item-meta">
                      <StatusBadge status={item.computed_status} />
                      <span>应还 {item.expected_return_date}</span>
                    </div>
                    <ArrowRight size={14} className="todo-arrow" />
                  </div>
                ))}
              </div>
            </div>

            <div className="todo-column">
              <div className="todo-column-header todo-danger">
                <AlertTriangle size={16} />
                <span>逾期借出</span>
                <strong>{todos.overdue_borrowed.length}</strong>
              </div>
              <div className="todo-list">
                {todos.overdue_borrowed.map((item) => (
                  <div
                    className="todo-item todo-clickable"
                    key={item.id}
                    onClick={handleBorrowClick}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="todo-item-main">
                      <strong>{item.license_name}</strong>
                      <span>{item.borrower} 借用</span>
                    </div>
                    <div className="todo-item-meta">
                      <StatusBadge status={item.computed_status} />
                      <span>应还 {item.expected_return_date}</span>
                    </div>
                    <ArrowRight size={14} className="todo-arrow" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
