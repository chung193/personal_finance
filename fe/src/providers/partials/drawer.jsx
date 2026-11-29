import {
    Drawer as DrawerPrimitive,
    DrawerContent,
    DrawerHeader,
    DrawerTitle,
} from "@/components/ui/drawer"

export default function Drawer({
    drawerTitle,
    drawerOpen,
    closeDrawer,
    drawerContent,
}) {
    return (
        <DrawerPrimitive
            open={drawerOpen}
            swipeDirection="right"
            onOpenChange={(open) => {
                if (!open) closeDrawer()
            }}
        >
            <DrawerContent>
                <DrawerHeader>
                    <DrawerTitle>{drawerTitle}</DrawerTitle>
                </DrawerHeader>
                {drawerContent}
            </DrawerContent>
        </DrawerPrimitive>
    )
}
