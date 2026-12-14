class ServiceError(Exception):
    """Raised by services when something is wrong.

    main.py turns it into a clean JSON error like {"detail": "..."}.
    """

    def __init__(self, status_code: int, detail: str):
        self.status_code = status_code
        self.detail = detail
        super().__init__(detail)
