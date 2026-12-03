import React, { createContext, useState, useContext } from 'react'
import Notification from './partials/notification'
import Loading from './partials/loading'
import Modal from './partials/modal'
import Drawer from './partials/drawer'
import Confirm from './partials/confirm'

const GlobalContext = createContext()

export const useGlobalContext = () => {
    return useContext(GlobalContext)
}

const GlobalProvider = ({ children }) => {

    const [notification, setNotification] = useState(null)

    const showNotification = (title, description, type = 'info') => {
        setNotification({ title, description, type })
    }

    const [confirm, setConfirm] = useState({
        open: false,
        title: '',
        content: '',
        onConfirm: () => { },
        onCancel: () => { }
    })


    const showConfirm = (title, content, onConfirm = () => { }, onCancel = () => { }) => {
        setConfirm({ open: true, title, content, onConfirm, onCancel });
    };
    const closeConfirm = () => {
        setConfirm({ open: false, title: '', content: '', onConfirm: () => { }, onCancel: () => { } });
    };


    const [loading, setLoading] = useState(false)
    const [modalOpen, setModalOpen] = useState(false)
    const [modalTitle, setModalTitle] = useState(null)
    const [modalContent, setModalContent] = useState(null)
    const [modalLoading, setModalLoading] = useState(false)



    const showLoading = () => setLoading(true)
    const hideLoading = () => setLoading(false)

    const openModal = (title, content, { loading: isLoading = false } = {}) => {
        setModalTitle(title)
        setModalContent(content)
        setModalLoading(isLoading)
        setModalOpen(true)
    }
    const closeModal = () => {
        setModalTitle(null)
        setModalContent(null)
        setModalLoading(false)
        setModalOpen(false)
    }

    const [drawerTitle, setDrawerTitle] = useState('');
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [drawerContent, setDrawerContent] = useState(null);
    const [drawerCloseCallback, setDrawerCloseCallback] = useState(null);

    const openDrawer = ({ title, content, onCloseCallback = null }) => {
        setDrawerTitle(title);
        setDrawerContent(content);
        setDrawerOpen(true);
        setDrawerCloseCallback(() => onCloseCallback);
    };

    const closeDrawer = () => {
        setDrawerTitle('');
        setDrawerContent(null);
        setDrawerOpen(false);
        if (drawerCloseCallback) drawerCloseCallback();
    };

    return (
        <GlobalContext.Provider
            value={{
                showNotification,
                showLoading,
                hideLoading,
                openModal,
                closeModal,
                setModalLoading,
                openDrawer,
                closeDrawer,
                showConfirm,
                closeConfirm
            }}
        >
            {children}
            <Notification notification={notification} />

            {loading && <Loading />}

            <Modal
                title={modalTitle}
                open={modalOpen}
                handleClose={closeModal}
                loading={modalLoading}>
                {modalContent}
            </Modal>

            <Drawer
                drawerTitle={drawerTitle}
                drawerOpen={drawerOpen}
                drawerCloseCallback={drawerCloseCallback}
                closeDrawer={closeDrawer}
                drawerContent={drawerContent}
            />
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

export default GlobalProvider