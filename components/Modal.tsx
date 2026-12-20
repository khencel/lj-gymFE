
"use client";

import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";
import styles from "./Modal.module.css";

interface CustomModalProps {
    show: boolean;
    handleClose: () => void;
    content: React.ReactNode;
    title?: string;
    onSave?: () => void;
    saveText?: string;
    showSave?: boolean;
    size?: "lg" | "sm" | "xl";
    variant?: "default" | "gold";
}

export default function CustomModal({
    show,
    handleClose,
    content,
    title = "Modal heading",
    onSave,
    saveText = "Save Changes",
    showSave = true,
    size = "lg",
    variant = "default",
}: CustomModalProps) {
    const isGold = variant === "gold";

    return (
        <Modal
            size={size}
            show={show}
            onHide={handleClose}
            centered
            dialogClassName={isGold ? styles.goldDialog : ""}
            contentClassName={isGold ? styles.goldContent : ""}
        >
            <Modal.Header
                closeButton
                className={isGold ? styles.goldHeader : ""}
            >
                <Modal.Title className={isGold ? styles.goldTitle : ""}>
                    {title}
                </Modal.Title>
            </Modal.Header>

            <Modal.Body className={isGold ? styles.goldBody : ""}>
                {content}
            </Modal.Body>

            <Modal.Footer className={isGold ? styles.goldFooter : ""}>
                <Button
                    onClick={handleClose}
                    className={isGold ? styles.goldCancelButton : "btnDefault"}
                >
                    Close
                </Button>

                {showSave && (
                    <Button
                        onClick={onSave}
                        className={isGold ? styles.goldSaveButton : "btnSuccess"}
                    >
                        {saveText}
                    </Button>
                )}
            </Modal.Footer>
        </Modal>
    );
}
