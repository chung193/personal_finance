import { useCallback, useState } from 'react'
import { GlobalContext } from './globalContext'
import Notification from './partials/notification'
import Loading from './partials/loading'
import Modal from './partials/modal'
import Confirm from './partials/confirm'

const emptyConfirm = { open: false, title: "", content: "", onConfirm: () => {}, onCancel: () => {} }

export default function GlobalProvider({ children }) {
    const [notification, setNotification] = useState(null)
    const [confirm, setConfirm] = useState(emptyConfirm)
    const [loading, setLoading] = useState(false)
    const [modal, setModal] = useState(null)
    const [modalLoading, setModalLoading] = useState(false)

    const showNotification = useCallback((title, description, type = "info") => {
        setNotification({ title, description, type })
    }, [])
    const showLoading = useCallback(() => setLoading(true), [])
    const hideLoading = useCallback(() => setLoading(false), [])

    function showConfirm(title, content, onConfirm = emptyConfirm.onConfirm, onCancel = emptyConfirm.onCancel) {
        setConfirm({ open: true, title, content, onConfirm, onCancel })
    }

    function closeConfirm() {
        setConfirm(emptyConfirm)
    }

    function openModal(title, content, { loading = false } = {}) {
        setModal({ title, content })
        setModalLoading(loading)
    }

    function closeModal() {
        setModal(null)
        setModalLoading(false)
    }

    return (
        <GlobalContext.Provider
            value={{
                showNotification,
                showLoading,
                hideLoading,
                openModal,
                closeModal,
                setModalLoading,
                showConfirm,
                closeConfirm
            }}
        >
            {children}
            <Notification notification={notification} />

            {loading && <Loading />}

            <Modal
                title={modal?.title}
                open={Boolean(modal)}
                handleClose={closeModal}
                loading={modalLoading}>
                {modal?.content}
            </Modal>

            <Confirm
                title={confirm.title}
                content={confirm.content}
                open={confirm.open}
                onConfirm={confirm.onConfirm}
                onCancel={confirm.onCancel}
                onClose={closeConfirm}
            />
        </GlobalContext.Provider>
    )
}
