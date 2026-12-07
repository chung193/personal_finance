import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { CalendarDays, Check, Clock3, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useGlobalContext } from "@/providers/globalProvider"
import apiService from "@/services/common"
import EventModal from "./EventModal"
import { bi } from "@/lib/bilingual"

function getData() {
    return apiService.get("event/all")
        .then((response) => response.data.data ?? [])
}

function formatEventDates(event) {
    if (event.start_date && event.end_date) {
        return `${event.start_date} – ${event.end_date}`
    }
    return event.start_date ?? event.end_date ?? "Chưa đặt thời gian"
}

export default function EventPage() {
    const { hideLoading, openModal, showConfirm, showLoading, showNotification } = useGlobalContext()
    const [events, setEvents] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [loadError, setLoadError] = useState(false)

    const loadEvents = async (withSpinner = true) => {
        if (withSpinner) showLoading()
        try {
            setEvents(await getData())
            setLoadError(false)
        } catch (error) {
            console.error(error)
            setLoadError(true)
            showNotification(
                "Không thể tải danh sách sự kiện",
                error.response?.data?.message ?? "Vui lòng thử lại.",
                "error"
            )
        } finally {
            if (withSpinner) hideLoading()
            setIsLoading(false)
        }
    }

    useEffect(() => {
        let isActive = true
        getData()
            .then((data) => {
                if (!isActive) return
                setEvents(data)
                setLoadError(false)
            })
            .catch((error) => {
                if (!isActive) return
                console.error(error)
                setLoadError(true)
                showNotification(
                    "Không thể tải danh sách sự kiện",
                    error.response?.data?.message ?? "Vui lòng thử lại.",
                    "error"
                )
            })
            .finally(() => {
                if (isActive) setIsLoading(false)
            })

        return () => {
            isActive = false
        }
        // Load once; notification callback identity is not relevant.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const openAddModal = () => {
        openModal("Tạo sự kiện", <EventModal onSaved={() => loadEvents(false)} />)
    }

    const openEditModal = (event) => {
        openModal("Sửa sự kiện", <EventModal event={event} onSaved={() => loadEvents(false)} />)
    }

    const deleteEvent = async (event) => {
        showLoading()
        try {
            await apiService.delete(`event/${event.id}`)
            setEvents((current) => current.filter((item) => item.id !== event.id))
            showNotification(
                "Đã xóa sự kiện",
                "Các giao dịch vẫn được giữ lại và sẽ không còn gắn với sự kiện này.",
                "success"
            )
        } catch (error) {
            console.error(error)
            showNotification(
                "Không thể xóa sự kiện",
                error.response?.data?.message ?? "Vui lòng thử lại.",
                "error"
            )
        } finally {
            hideLoading()
        }
    }

    const confirmDelete = (event) => {
        showConfirm(
            "Xóa sự kiện?",
            `Bạn có chắc muốn xóa “${event.name}”? Các giao dịch sẽ được giữ lại nhưng bỏ liên kết sự kiện.`,
            () => void deleteEvent(event)
        )
    }

    return (
        <div className="app-page">
            <header className="app-page-header">
                <div>
                    <h1 className="app-page-title">{bi("Quản lý sự kiện", "Manage events")}</h1>
                    <p className="app-page-description">{bi("Tạo sự kiện và theo dõi các giao dịch phát sinh trong từng sự kiện.", "Create events and track transactions for each event.")}</p>
                </div>
                <div className="flex gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        className="rounded"
                        disabled={isLoading}
                        onClick={() => void loadEvents()}
                    >
                        <RefreshCw aria-hidden="true" />
                        {bi("Tải lại", "Refresh")}
                    </Button>
                    <Button type="button" className="rounded" onClick={openAddModal}>
                        <Plus aria-hidden="true" />
                        {bi("Tạo sự kiện", "Create event")}
                    </Button>
                </div>
            </header>

            {isLoading ? (
                <div className="rounded-lg border border-dashed border-border px-4 py-12 text-center text-sm text-muted-foreground">
                    Đang tải sự kiện...
                </div>
            ) : loadError ? (
                <div className="rounded-lg border border-dashed border-border px-4 py-12 text-center">
                    <p className="font-medium">Không thể tải danh sách sự kiện</p>
                    <Button
                        type="button"
                        variant="outline"
                        className="mt-3 rounded"
                        onClick={() => void loadEvents()}
                    >
                        {bi("Thử lại", "Try again")}
                    </Button>
                </div>
            ) : events.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border px-4 py-12 text-center">
                    <CalendarDays aria-hidden="true" className="mx-auto size-8 text-muted-foreground" />
                    <p className="mt-2 font-medium">Chưa có sự kiện nào</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Tạo sự kiện để nhóm các giao dịch liên quan vào cùng một nơi.
                    </p>
                </div>
            ) : (
                <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Danh sách sự kiện">
                    {events.map((event) => (
                        <article key={event.id} className="app-panel flex flex-col p-5">
                            <div className="flex items-start justify-between gap-3">
                                <h2 className="text-lg font-semibold">{event.name}</h2>
                                <Badge variant="outline" className={event.is_completed
                                    ? "shrink-0 border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
                                    : "shrink-0 border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300"}
                                >
                                    {event.is_completed ? (
                                        <><Check aria-hidden="true" />{bi("Hoàn thành", "Completed")}</>
                                    ) : (
                                        <><Clock3 aria-hidden="true" />{bi("Đang diễn ra", "In progress")}</>
                                    )}
                                </Badge>
                            </div>
                            <p className="mt-2 min-h-10 text-sm text-muted-foreground">
                                {event.description || "Không có mô tả"}
                            </p>
                            <div className="mt-3 flex items-center justify-between gap-3 text-sm text-muted-foreground">
                                <span>{formatEventDates(event)}</span>
                                <span>{event.transactions_count ?? 0} giao dịch</span>
                            </div>
                            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                                <Link
                                    to={`/events/${event.id}`}
                                    className="text-sm font-medium text-primary hover:underline"
                                >
                                    {bi("Quản lý giao dịch", "Manage transactions")}
                                </Link>
                                <div className="flex gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="rounded"
                                        aria-label={`Sửa sự kiện ${event.name}`}
                                        onClick={() => openEditModal(event)}
                                    >
                                        <Pencil aria-hidden="true" />
                                        {bi("Sửa", "Edit")}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        size="sm"
                                        className="rounded"
                                        aria-label={`Xóa sự kiện ${event.name}`}
                                        onClick={() => confirmDelete(event)}
                                    >
                                        <Trash2 aria-hidden="true" />
                                        {bi("Xóa", "Delete")}
                                    </Button>
                                </div>
                            </div>
                        </article>
                    ))}
                </section>
            )}
        </div>
    )
}
