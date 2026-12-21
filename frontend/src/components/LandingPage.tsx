import { Link } from "react-router-dom";

export default function LandingPage() {
  return (
    <section className="landing">
      <div className="layout">
        <main
          className="main"
          style={{
            maxWidth: "860px",
            margin: "0 auto",
            padding: "20px",
          }}
        >
          <header
            className="topbar"
            style={{
              textAlign: "center",
              padding: "60px 20px 40px",
            }}
          >
            <div
              className="topbar-title"
              style={{
                margin: "0 auto",
                maxWidth: "640px",
              }}
            >
              <h1
                style={{
                  fontSize: "36px",
                  letterSpacing: "-0.02em",
                  marginBottom: "8px",
                  color: "#1c1e21",
                }}
              >
                SupportDesk
              </h1>
              <p
                style={{
                  color: "#6f747c",
                  fontSize: "16px",
                  margin: "0",
                }}
              >
                Modern customer relationship management
              </p>
            </div>
          </header>

          <div
            className="landing-features"
            style={{
              margin: "40px 0",
              textAlign: "center",
            }}
          >
            <div
              style={{
                margin: "0 auto 24px",
                maxWidth: "480px",
              }}
            >
              <p
                style={{
                  color: "#6f747c",
                  fontSize: "15px",
                  lineHeight: "1.6",
                }}
              >
                Manage your customers, track support tickets, and collaborate with your team—all in one
                intuitive platform. Built for speed and simplicity.
              </p>
            </div>

            <div
              style={{
                display: "inline-flex",
                gap: "16px",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  minWidth: "180px",
                  padding: "20px",
                  background: "#fff",
                  border: "1px solid #e6e6e3",
                  borderRadius: "9px",
                  boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
                }}
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="#1c1e21"
                  style={{ marginBottom: "8px", display: "block" }}
                >
                  <path
                    d="M12 2c5.523 0 10 4.477 10 10s-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2zm0 2c3.309 0 6 2.691 6 6s-2.691 6-6 6S6 11.309 6 8 8.309 2 12 2zm0-2c-3.309 0-6-2.691-6-6s2.691-6 6-6zm3.5 11.357c-.601-.451-1.076-.976-1.437-1.569a6.967 6.967 0 0 0-.528-2.057c.03-.326.047-.665.047-1 0-.326-.018-.659-.047-1a6.975 6.975 0 0 0-1.437-1.573c-.378-.378-1.016-.378-1.394 0a6.97 6.97 0 0 0-1.436 1.573c-.361.361-.576.79-.576 1.25 0 .46.117.888.175 1.309a13.122 13.122 0 0 1-1.44 3.208c-.378.378-.723.567-1.128.647-.404.08- .768.146-1.221.137a11.958 11.958 0 0 1-1.08-1.57c-.378-.378-.723-.567-1.128-.647a13.134 13.134 0 0 1-1.44-3.208c-.058-.422-.117-.849-.175-1.309a13.114 13.114 0 0 1-.576-1.25c.01-.454.154-.887.576-1.25 1.029-.887 1.68-1.396 2.419-2.076-.06-.06-.12-.109-.175-.137a11.966 11.966 0 0 1-1.081 1.57c-.404.081-.768.146-1.221.137a6.971 6.971 0 0 0-1.129.65 6.966 6.966 0 0 0-.528 2.057c-.361.361-.576.79-.576 1.25 0 .46.117.888.175 1.309z"
                  />
                </svg>
                <strong style={{ fontSize: "14px", color: "#1c1e21" }}>Ticket Tracking</strong>
                <p
                  style={{
                    color: "#6f747c",
                    fontSize: "12px",
                    margin: "4px 0 0",
                  }}
                >
                  View and resolve support tickets
                </p>
              </div>
              <div
                style={{
                  minWidth: "180px",
                  padding: "20px",
                  background: "#fff",
                  border: "1px solid #e6e6e3",
                  borderRadius: "9px",
                  boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
                }}
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="#1c1e21"
                  style={{ marginBottom: "8px", display: "block" }}
                >
                  <path
                    d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 2c3.309 0 6 2.691 6 6s-2.691 6-6 6S6 11.309 6 8 8.309 2 12 2zm-4 5.658a1 1 0 0 1 0-1.714 1 1 0 0 1 1.414-.514l3.87 1.45a1 1 0 0 1 .382.858l-3.87 3.338a1 1 0 0 1-.858.382zM4.96 15.316a1 1 0 0 1 .175-1.082l.358-.768c.13-.442.429-.793.83-.913a1 1 0 0 1 1.083-.15l.33.085a1 1 0 0 1 .868.305l-.165 3.087a1 1 0 0 1-.766.585l-3.517-1.1zM2 12q0-5.525 3.868-9.397l.588.017c.325.006.668.02.1014.043.346.034.668.08.973.166l.337-.058c.136-.005.275-.008.41-.012.454-.016.881-.058 1.28-.183a9.977 9.977 0 0 1 .777-1.239l-.268-.315c-.1-.02-.2-.043-.298-.043-.164 0-.308.02-.43.053-.34.064-.635.163-.89.305-.664.375-.156.203-.228.398-.228.679 0 .326.067.635.137.868.14.07.04.137.063.195.053.219-.058.41-.144.567-.166.45-.066.835-.227a8.027 8.027 0 0 1 .387-1.083l-.11-.33a1 1 0 0 1 .195-.855l.26.058c.053.006.096.01.132.023.116.045.22.08.32.137a9.962 9.962 0 0 1 .71.557l-.22.254c-.083.095-.157.19-.22.295a1 1 0 0 1-.118.776l-.26-.11c-.054-.02-.108-.04-.158-.068a1 1 0 0 1-.03-.326l.243-3.312a1 1 0 0 1 .335-.15l.295.095a1 1 0 0 1 .317.21l-.177 3.245a1 1 0 0 1-.304.688l-3.468 1.095z"
                  />
                </svg>
                <strong style={{ fontSize: "14px", color: "#1c1e21" }}>Customer Profiles</strong>
                <p
                  style={{
                    color: "#6f747c",
                    fontSize: "12px",
                    margin: "4px 0 0",
                  }}
                >
                  Store and organize customer data
                </p>
              </div>
              <div
                style={{
                  minWidth: "180px",
                  padding: "20px",
                  background: "#fff",
                  border: "1px solid #e6e6e3",
                  borderRadius: "9px",
                  boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
                }}
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="#1c1e21"
                  style={{ marginBottom: "8px", display: "block" }}
                >
                  <path
                    d="M12 2c-5.523 0-10 4.477-10 10s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm0 2c-3.309 0-6-2.691-6-6s2.691-6 6-6 6 2.691 6 6-2.691 6-6 zm0-2c3.309 0 6 2.691 6 6s-2.691 6-6 6S6 11.309 6 8 8.309 2 12 2M4.98 14.193a1 1 0 0 1 0-1.823l.378.858c.538.094.876.31.98.637.05.144.076.306.07.485l-.12.755a1 1 0 0 1-.126.658l-.378-.858a1 1 0 0 1-.066-1.718c-.02-.683.233-1.293.68-1.733a4.977 4.977 0 0 1 1.361-.31l.31-.155c.307-.154.52-.43.58-.823a4.968 4.968 0 0 1 .244-1.585c0-.365-.027-.713-.07-1.055a2.978 2.978 0 0 1 .055-1.248l-.12.753c-.036.585-.237.994-.556 1.195a4.969 4.969 0 0 1-.723.15l-.31.155c-.282.14-.55.38-.74.68a4.963 4.963 0 0 1-.283 1.133c0 .377.063.736.133 1.083.06.317.137.627.175 1.005.03.3.04.582.03.88l-.01.12a1 1 0 0 1-.066.23l-.378.858c-.21.44-.48.797-.81.977a4.985 4.985 0 0 1-1.082-.07l-.378-.858c-.538-.094-.876-.31-.98-.637-.05-.144-.076-.306-.07-.485l.12-.755a1 1 0 0 1 .126-.658l.378.858a1 1 0 0 1 .066 1.718c.02.683-.233 1.293-.68 1.733a4.976 4.976 0 0 1-1.361.31l-.31.155c-.307.154-.52.43-.58.823a4.967 4.967 0 0 1-.244 1.585c0 .365.027.713.07 1.055a2.977 2.977 0 0 1-.055 1.248l.12-.753c.036-.585.237-.994.556-1.195a4.968 4.968 0 0 1 .723-.15l.31-.155c.282-.14.55-.38.74-.68a4.962 4.962 0 0 1 .283-1.133c0-.377-.063-.736-.133-1.083-.06-.317-.137-.627-.175-1.005z"
                  />
                </svg>
                <strong style={{ fontSize: "14px", color: "#1c1e21" }}>Analytics</strong>
                <p
                  style={{
                    color: "#6f747c",
                    fontSize: "12px",
                    margin: "4px 0 0",
                  }}
                >
                  Data-driven insights
                </p>
              </div>
            </div>
          </div>

          <div
            style={{
              textAlign: "center",
              margin: "32px 0",
            }}
          >
            <Link
              to="/dashboard"
              style={{
                display: "inline-block",
                background: "#1c1e21",
                color: "#fff",
                border: "none",
                padding: "10px 24px",
                borderRadius: "7px",
                fontWeight: "550",
                fontSize: "14px",
                cursor: "pointer",
                textDecoration: "none",
              }}
            >
              Log In
            </Link>
          </div>

          <div
            style={{
              marginTop: "40px",
              borderTop: "1px solid #e6e6e3",
              paddingTop: "32px",
            }}
          >
            <p
              style={{
                color: "#9aa0a8",
                fontSize: "13px",
              }}
            >
              2025 SupportDesk CRM. All rights reserved.
            </p>
          </div>
        </main>
      </div>
    </section>
  );
}