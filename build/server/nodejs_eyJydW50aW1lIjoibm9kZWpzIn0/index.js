import { jsx, jsxs } from "react/jsx-runtime";
import { PassThrough } from "node:stream";
import { createReadableStreamFromReadable } from "@react-router/node";
import { ServerRouter, UNSAFE_withComponentProps, Outlet, UNSAFE_withErrorBoundaryProps, isRouteErrorResponse, Meta, Links, ScrollRestoration, Scripts, Link } from "react-router";
import { isbot } from "isbot";
import { renderToPipeableStream } from "react-dom/server";
import Webcam from "react-webcam";
import React, { useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import Cube from "cubejs";
const streamTimeout = 5e3;
function handleRequest(request, responseStatusCode, responseHeaders, routerContext, loadContext) {
  if (request.method.toUpperCase() === "HEAD") {
    return new Response(null, {
      status: responseStatusCode,
      headers: responseHeaders
    });
  }
  return new Promise((resolve, reject) => {
    let shellRendered = false;
    let userAgent = request.headers.get("user-agent");
    let readyOption = userAgent && isbot(userAgent) || routerContext.isSpaMode ? "onAllReady" : "onShellReady";
    let timeoutId = setTimeout(
      () => abort(),
      streamTimeout + 1e3
    );
    const { pipe, abort } = renderToPipeableStream(
      /* @__PURE__ */ jsx(ServerRouter, { context: routerContext, url: request.url }),
      {
        [readyOption]() {
          shellRendered = true;
          const body = new PassThrough({
            final(callback) {
              clearTimeout(timeoutId);
              timeoutId = void 0;
              callback();
            }
          });
          const stream = createReadableStreamFromReadable(body);
          responseHeaders.set("Content-Type", "text/html");
          pipe(body);
          resolve(
            new Response(stream, {
              headers: responseHeaders,
              status: responseStatusCode
            })
          );
        },
        onShellError(error) {
          reject(error);
        },
        onError(error) {
          responseStatusCode = 500;
          if (shellRendered) {
            console.error(error);
          }
        }
      }
    );
  });
}
const entryServer = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: handleRequest,
  streamTimeout
}, Symbol.toStringTag, { value: "Module" }));
const links = () => [{
  rel: "preconnect",
  href: "https://fonts.googleapis.com"
}, {
  rel: "preconnect",
  href: "https://fonts.gstatic.com",
  crossOrigin: "anonymous"
}, {
  rel: "stylesheet",
  href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap"
}, {
  rel: "icon",
  href: "/build/client/diamondsinall.jfif"
}];
function Layout({
  children
}) {
  return /* @__PURE__ */ jsxs("html", {
    lang: "en-CA",
    children: [/* @__PURE__ */ jsxs("head", {
      children: [/* @__PURE__ */ jsx("meta", {
        charSet: "utf-8"
      }), /* @__PURE__ */ jsx("meta", {
        name: "viewport",
        content: "width=device-width, initial-scale=1"
      }), /* @__PURE__ */ jsx(Meta, {}), /* @__PURE__ */ jsx(Links, {})]
    }), /* @__PURE__ */ jsxs("body", {
      children: [children, /* @__PURE__ */ jsx(ScrollRestoration, {}), /* @__PURE__ */ jsx(Scripts, {})]
    })]
  });
}
const root = UNSAFE_withComponentProps(function App() {
  return /* @__PURE__ */ jsx(Outlet, {});
});
const ErrorBoundary = UNSAFE_withErrorBoundaryProps(function ErrorBoundary2({
  error
}) {
  let message = "OOP!";
  let details = "An expected error occurred.";
  let stack;
  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Error";
    details = error.status === 404 ? "The requested page is trying to be found." : error.statusText || details;
  }
  return /* @__PURE__ */ jsxs("main", {
    className: "pt-16 p-4 container mx-auto",
    children: [/* @__PURE__ */ jsx("h1", {
      children: message
    }), /* @__PURE__ */ jsx("p", {
      children: details
    }), stack]
  });
});
const route0 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  ErrorBoundary,
  Layout,
  default: root,
  links
}, Symbol.toStringTag, { value: "Module" }));
async function sendImages(images) {
  const response = await fetch("http://localhost:5173/solve", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ images })
  });
  const data = await response.json();
  return data.solution;
}
const MODEL = "rubiks-cube-colors/2";
const API = "https://detect.roboflow.com/";
function convertColor(c) {
  switch (c) {
    case "w":
      return "white";
    case "y":
      return "yellow";
    case "r":
      return "red";
    case "o":
      return "orange";
    case "b":
      return "blue";
    case "g":
      return "green";
    default:
      return null;
  }
}
function blankCube() {
  return {
    U: Array(9).fill("white"),
    D: Array(9).fill("yellow"),
    F: Array(9).fill("green"),
    B: Array(9).fill("blue"),
    L: Array(9).fill("orange"),
    R: Array(9).fill("red")
  };
}
function Scanner() {
  const webcamRef = useRef(null);
  const [frames, setFrames] = useState([]);
  const [cube2, setCube] = useState(null);
  async function capture() {
    const imgs = [];
    for (let i = 0; i < 100; i++) {
      const img = webcamRef.current?.getScreenshot();
      if (img)
        imgs.push(img);
      await new Promise(
        (r) => setTimeout(r, 100)
      );
    }
    setFrames(imgs);
    const state = await scanCube(imgs);
    setCube(state);
  }
  async function scanCube(imgs) {
    const detections = [];
    for (const img of imgs) {
      const response = await axios.post(
        `${API}${MODEL}`,
        img.split(",")[1],
        {
          params: {
            api_key: "YOUR_ROBOFLOW_KEY"
          },
          headers: {
            "Content-Type": "application/x-www-form-urlencoded"
          }
        }
      );
      detections.push(
        response.data
      );
    }
    return mapPredictions(
      detections
    );
  }
  function mapPredictions(predictions) {
    const cube22 = blankCube();
    const stickers = [];
    for (const frame of predictions) {
      for (const p of frame.predictions ?? []) {
        const color = convertColor(
          p.class
        );
        if (color)
          stickers.push(color);
      }
    }
    if (stickers.length >= 54) {
      cube22.F = stickers.slice(0, 9);
      cube22.R = stickers.slice(9, 18);
      cube22.U = stickers.slice(18, 27);
      cube22.L = stickers.slice(27, 36);
      cube22.D = stickers.slice(36, 45);
      cube22.B = stickers.slice(45, 54);
    }
    return cube22;
  }
  return /* @__PURE__ */ jsx(
    "div",
    {
      style: {
        minHeight: "100vh",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "60px 24px",
        boxSizing: "border-box",
        background: "radial-gradient(circle at 50% 0%, #252525 0%, #111 45%, #070707 100%)",
        color: "white",
        fontFamily: "Inter, system-ui, sans-serif"
      },
      children: /* @__PURE__ */ jsxs(
        "div",
        {
          style: {
            width: "100%",
            maxWidth: "900px",
            textAlign: "center"
          },
          children: [
            /* @__PURE__ */ jsx(
              "div",
              {
                style: {
                  display: "inline-block",
                  padding: "6px 14px",
                  marginBottom: "18px",
                  border: "1px solid #333",
                  borderRadius: "999px",
                  background: "#151515",
                  color: "#888",
                  fontSize: "11px",
                  fontWeight: "600",
                  letterSpacing: "2px",
                  textTransform: "uppercase"
                },
                children: "RUbit's Vision"
              }
            ),
            /* @__PURE__ */ jsxs(
              "h1",
              {
                style: {
                  margin: "0",
                  fontSize: "clamp(40px, 6vw, 64px)",
                  lineHeight: "1.05",
                  fontWeight: "800",
                  letterSpacing: "-2px"
                },
                children: [
                  "Rubik's Cube",
                  /* @__PURE__ */ jsx("br", {}),
                  /* @__PURE__ */ jsx("span", { style: { color: "#666" }, children: "Scanner" })
                ]
              }
            ),
            /* @__PURE__ */ jsx(
              "p",
              {
                style: {
                  margin: "20px auto 40px",
                  maxWidth: "560px",
                  color: "#888",
                  fontSize: "16px",
                  lineHeight: "1.7"
                },
                children: "Position your cube in front of the camera and let RUbit's analyze its colors and orientation."
              }
            ),
            /* @__PURE__ */ jsx(
              "div",
              {
                style: {
                  position: "relative",
                  width: "100%",
                  maxWidth: "720px",
                  margin: "0 auto",
                  padding: "8px",
                  borderRadius: "20px",
                  background: "#151515",
                  border: "1px solid #303030",
                  boxShadow: "0 30px 80px rgba(0,0,0,0.45)",
                  boxSizing: "border-box"
                },
                children: /* @__PURE__ */ jsxs(
                  "div",
                  {
                    style: {
                      position: "relative",
                      overflow: "hidden",
                      borderRadius: "14px",
                      background: "#050505"
                    },
                    children: [
                      /* @__PURE__ */ jsx(
                        Webcam,
                        {
                          ref: webcamRef,
                          screenshotFormat: "image/jpeg",
                          videoConstraints: {
                            facingMode: "environment"
                          },
                          style: {
                            display: "block",
                            width: "100%",
                            aspectRatio: "16 / 10",
                            objectFit: "cover"
                          }
                        }
                      ),
                      /* @__PURE__ */ jsx(
                        "div",
                        {
                          style: {
                            position: "absolute",
                            inset: "25px",
                            border: "1px solid rgba(255,255,255,0.3)",
                            borderRadius: "10px",
                            pointerEvents: "none"
                          }
                        }
                      ),
                      /* @__PURE__ */ jsx(
                        "div",
                        {
                          style: {
                            position: "absolute",
                            top: "18px",
                            left: "20px",
                            padding: "5px 9px",
                            borderRadius: "5px",
                            background: "rgba(0,0,0,0.65)",
                            color: "#aaa",
                            fontSize: "10px",
                            letterSpacing: "1.5px"
                          },
                          children: "CAMERA ACTIVE"
                        }
                      )
                    ]
                  }
                )
              }
            ),
            /* @__PURE__ */ jsx(
              "button",
              {
                onClick: capture,
                style: {
                  marginTop: "24px",
                  padding: "14px 42px",
                  border: "none",
                  borderRadius: "10px",
                  background: "#fff",
                  color: "#111",
                  fontSize: "15px",
                  fontWeight: "700",
                  cursor: "pointer",
                  boxShadow: "0 10px 30px rgba(255,255,255,0.08)"
                },
                children: "Scan Cube"
              }
            ),
            cube2 && /* @__PURE__ */ jsxs(
              "div",
              {
                style: {
                  width: "100%",
                  maxWidth: "720px",
                  margin: "35px auto 0",
                  padding: "20px",
                  boxSizing: "border-box",
                  textAlign: "left",
                  borderRadius: "14px",
                  background: "#111",
                  border: "1px solid #292929"
                },
                children: [
                  /* @__PURE__ */ jsx(
                    "div",
                    {
                      style: {
                        marginBottom: "10px",
                        color: "#666",
                        fontSize: "11px",
                        fontWeight: "600",
                        letterSpacing: "1.5px",
                        textTransform: "uppercase"
                      },
                      children: "Detected Cube"
                    }
                  ),
                  /* @__PURE__ */ jsx(
                    "pre",
                    {
                      style: {
                        margin: 0,
                        padding: "15px",
                        overflow: "auto",
                        borderRadius: "8px",
                        background: "#080808",
                        color: "#aaa",
                        fontSize: "12px",
                        lineHeight: "1.6"
                      },
                      children: JSON.stringify(
                        cube2,
                        null,
                        2
                      )
                    }
                  )
                ]
              }
            ),
            frames.length > 0 && /* @__PURE__ */ jsxs(
              "div",
              {
                style: {
                  width: "100%",
                  maxWidth: "720px",
                  margin: "30px auto 0",
                  textAlign: "left"
                },
                children: [
                  /* @__PURE__ */ jsx(
                    "div",
                    {
                      style: {
                        marginBottom: "12px",
                        color: "#666",
                        fontSize: "11px",
                        fontWeight: "600",
                        letterSpacing: "1.5px",
                        textTransform: "uppercase"
                      },
                      children: "Captured Frames"
                    }
                  ),
                  /* @__PURE__ */ jsx(
                    "div",
                    {
                      style: {
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
                        gap: "10px"
                      },
                      children: frames.map((frame, i) => /* @__PURE__ */ jsx(
                        "img",
                        {
                          src: frame,
                          width: 120,
                          alt: `Frame ${i + 1}`,
                          style: {
                            width: "100%",
                            aspectRatio: "1",
                            objectFit: "cover",
                            borderRadius: "8px",
                            border: "1px solid #292929"
                          }
                        },
                        i
                      ))
                    }
                  )
                ]
              }
            )
          ]
        }
      )
    }
  );
}
const welcome = UNSAFE_withComponentProps(function Welcome() {
  const webcamRef = React.useRef(null);
  const [screenshots, setScreenshots] = React.useState([]);
  const [solution, setSolution] = React.useState("");
  const captureScreenshots = async () => {
    const captures = [];
    for (let i = 0; i < 100; ++i) {
      const imageSrc = webcamRef.current?.getScreenshot();
      if (imageSrc) captures.push(imageSrc);
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    setScreenshots(captures);
    try {
      const moves = await sendImages(captures);
      setSolution(moves);
    } catch (err) {
      console.error(err);
      setSolution("Failed to solve cube.");
    }
  };
  return /* @__PURE__ */ jsxs("main", {
    className: "min-h-screen text-white flex flex-col items-center overflow-hidden",
    style: {
      background: "radial-gradient(circle at 50% 0%, #252525 0%, #111 40%, #070707 100%)"
    },
    children: [/* @__PURE__ */ jsxs("nav", {
      className: "w-full flex items-center justify-between px-8 py-5",
      style: {
        borderBottom: "1px solid #292929",
        background: "rgba(10,10,10,0.75)",
        backdropFilter: "blur(12px)"
      },
      children: [/* @__PURE__ */ jsxs("div", {
        className: "flex items-center gap-3",
        children: [/* @__PURE__ */ jsx("div", {
          className: "w-9 h-9 rounded-lg flex items-center justify-center font-bold cube-color",
          style: {
            // background:
            //     "linear-gradient(135deg, #fff, #777)",
            color: "#111"
          },
          children: "𓃑"
        }), /* @__PURE__ */ jsx("span", {
          className: "font-semibold tracking-wide",
          children: "RUbit's"
        })]
      }), /* @__PURE__ */ jsx(Link, {
        to: "/cube",
        className: "px-5 py-2 rounded-lg text-sm font-semibold transition",
        style: {
          background: "#fff",
          color: "#111"
        },
        children: "Cube Editor"
      })]
    }), /* @__PURE__ */ jsxs("section", {
      className: "w-full max-w-6xl px-6 pt-16 pb-20 flex flex-col items-center text-center",
      children: [/* @__PURE__ */ jsx("div", {
        className: "px-3 py-1 rounded-full text-xs tracking-widest uppercase mb-6",
        style: {
          border: "1px solid #3a3a3a",
          background: "#171717",
          color: "#aaa"
        },
        children: "Revolving around problem solving."
      }), /* @__PURE__ */ jsxs("h1", {
        className: "font-bold tracking-tight",
        style: {
          fontSize: "clamp(42px, 7vw, 76px)",
          lineHeight: 1.05,
          maxWidth: "850px"
        },
        children: ["Solve your cube.", /* @__PURE__ */ jsx("br", {}), /* @__PURE__ */ jsx("span", {
          style: {
            color: "#777"
          },
          children: "One scan at a time."
        })]
      }), /* @__PURE__ */ jsxs("pre", {
        className: "mt-6 text-lg",
        style: {
          color: "#999",
          maxWidth: "620px",
          lineHeight: 1.7,
          fontFamily: "Courier New",
          whiteSpace: "pre-wrap",
          fontWeight: 900
        },
        children: ["Point your camera at your Rubik's Cube and let", /* @__PURE__ */ jsx("br", {}), "our RUbit's program analyze it to figure out a", /* @__PURE__ */ jsx("br", {}), "generative orientation for solution in solving"]
      }), /* @__PURE__ */ jsxs("div", {
        className: "mt-12 grid grid-cols-1 lg:grid-cols-2 gap-8 w-full items-center",
        children: [/* @__PURE__ */ jsxs("div", {
          className: "flex flex-col items-center",
          children: [typeof window !== "undefined" && /* @__PURE__ */ jsxs("div", {
            className: "relative rounded-2xl overflow-hidden",
            style: {
              width: "100%",
              maxWidth: "560px",
              aspectRatio: "16 / 10",
              border: "1px solid #383838",
              background: "#050505",
              boxShadow: "0 25px 80px rgba(0,0,0,0.5)"
            },
            children: [/* @__PURE__ */ jsx(Webcam, {
              audio: false,
              ref: webcamRef,
              screenshotFormat: "image/jpeg",
              videoConstraints: {
                facingMode: "user"
              },
              className: "w-full h-full object-cover"
            }), /* @__PURE__ */ jsx("div", {
              className: "absolute inset-5 pointer-events-none",
              style: {
                border: "1px solid rgba(255,255,255,0.35)",
                borderRadius: "12px"
              }
            }), /* @__PURE__ */ jsxs("div", {
              className: "absolute bottom-4 left-4 right-4 flex justify-between text-xs",
              style: {
                color: "#aaa"
              },
              children: [/* @__PURE__ */ jsx("span", {
                children: "CAMERA ACTIVE"
              }), /* @__PURE__ */ jsx("span", {
                children: "READY"
              })]
            })]
          }), /* @__PURE__ */ jsx("button", {
            onClick: captureScreenshots,
            className: "mt-5 px-7 py-3 rounded-xl font-semibold transition",
            style: {
              background: "#fff",
              color: "#111",
              boxShadow: "0 10px 35px rgba(255,255,255,0.08)"
            },
            children: "Scan Cube"
          }), /* @__PURE__ */ jsx("p", {
            className: "mt-3 text-xs",
            style: {
              color: "#666"
            },
            children: "Captures 100 frames for analysis"
          })]
        }), /* @__PURE__ */ jsxs("div", {
          className: "flex flex-col items-center",
          children: [/* @__PURE__ */ jsx("div", {
            className: "rounded-2xl p-5 w-full max-w-[560px]",
            style: {
              background: "#151515",
              border: "1px solid #292929"
            },
            children: /* @__PURE__ */ jsx("img", {
              src: DSPlay,
              alt: "Digital Signal Processing Logo",
              className: "w-full max-w-[360px] mx-auto rounded-xl",
              style: {
                opacity: 0.9
              }
            })
          }), /* @__PURE__ */ jsxs("div", {
            className: "mt-6 rounded-2xl p-5 w-full max-w-[560px]",
            style: {
              background: "#151515",
              border: "1px solid #292929"
            },
            children: [/* @__PURE__ */ jsx("div", {
              className: "text-xs uppercase tracking-widest mb-3",
              style: {
                color: "#666"
              },
              children: "How it works"
            }), /* @__PURE__ */ jsxs("div", {
              className: "grid grid-cols-3 gap-3",
              children: [/* @__PURE__ */ jsxs("div", {
                children: [/* @__PURE__ */ jsx("div", {
                  className: "text-2xl font-bold",
                  children: "01"
                }), /* @__PURE__ */ jsx("div", {
                  className: "text-xs mt-1",
                  style: {
                    color: "#888"
                  },
                  children: "Scan"
                })]
              }), /* @__PURE__ */ jsxs("div", {
                children: [/* @__PURE__ */ jsx("div", {
                  className: "text-2xl font-bold",
                  children: "02"
                }), /* @__PURE__ */ jsx("div", {
                  className: "text-xs mt-1",
                  style: {
                    color: "#888"
                  },
                  children: "Analyze"
                })]
              }), /* @__PURE__ */ jsxs("div", {
                children: [/* @__PURE__ */ jsx("div", {
                  className: "text-2xl font-bold",
                  children: "03"
                }), /* @__PURE__ */ jsx("div", {
                  className: "text-xs mt-1",
                  style: {
                    color: "#888"
                  },
                  children: "Solve"
                })]
              })]
            })]
          })]
        })]
      }), solution && /* @__PURE__ */ jsxs("div", {
        className: "mt-10 w-full max-w-3xl rounded-2xl p-6",
        style: {
          background: "#151515",
          border: "1px solid #383838"
        },
        children: [/* @__PURE__ */ jsx("div", {
          className: "text-xs uppercase tracking-widest",
          style: {
            color: "#777"
          },
          children: "Solution"
        }), /* @__PURE__ */ jsx("div", {
          className: "mt-3 font-mono text-xl break-words",
          children: solution
        })]
      })]
    }), /* @__PURE__ */ jsxs("section", {
      className: "w-full max-w-5xl px-6 pb-20 flex flex-col items-center",
      children: [/* @__PURE__ */ jsxs("div", {
        className: "text-center mb-8",
        children: [/* @__PURE__ */ jsx("h2", {
          className: "text-3xl font-bold",
          children: "Manual Cube Editor"
        }), /* @__PURE__ */ jsx("p", {
          className: "mt-2",
          style: {
            color: "#777"
          },
          children: "Prefer entering the cube yourself?"
        })]
      }), /* @__PURE__ */ jsxs("div", {
        className: "w-full max-w-[500px] p-5 rounded-2xl",
        style: {
          background: "#151515",
          border: "1px solid #292929"
        },
        children: [/* @__PURE__ */ jsx("img", {
          src: "/1273436.png",
          alt: "Rubik's Cube Artwork Deep Etched",
          className: "block w-full rounded-xl"
        }), /* @__PURE__ */ jsx(Link, {
          to: "/cube",
          className: "mt-5 block text-center w-full py-3 rounded-xl font-semibold",
          style: {
            background: "#fff",
            color: "#111"
          },
          children: "Open Cube Editor"
        })]
      })]
    }), screenshots.length > 0 && /* @__PURE__ */ jsxs("section", {
      className: "w-full max-w-6xl px-6 pb-20",
      children: [/* @__PURE__ */ jsxs("div", {
        className: "mb-5",
        children: [/* @__PURE__ */ jsx("h2", {
          className: "text-xl font-semibold",
          children: "Captured Frames"
        }), /* @__PURE__ */ jsxs("p", {
          className: "text-sm mt-1",
          style: {
            color: "#666"
          },
          children: [screenshots.length, " frames captured"]
        })]
      }), /* @__PURE__ */ jsx("div", {
        className: "grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3",
        children: screenshots.map((src, index) => /* @__PURE__ */ jsx("img", {
          src,
          alt: `Screenshot ${index + 1}`,
          className: "w-full aspect-square object-cover rounded-lg",
          style: {
            border: "1px solid #292929"
          }
        }, index))
      })]
    }), /* @__PURE__ */ jsx("div", {
      className: "w-full flex justify-center pb-16",
      children: /* @__PURE__ */ jsx(Scanner, {})
    }), /* @__PURE__ */ jsx("footer", {
      className: "w-full py-6 text-center text-xs",
      style: {
        borderTop: "1px solid #222",
        color: "#555"
      },
      children: "(R)(N)otational · Intelligent Cube Analysis"
    })]
  });
});
const route1 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: welcome
}, Symbol.toStringTag, { value: "Module" }));
Cube.initSolver();
function normalizeCube(cubeString) {
  const faces = {
    U: cubeString.slice(0, 9).split(""),
    R: cubeString.slice(9, 18).split(""),
    F: cubeString.slice(18, 27).split(""),
    D: cubeString.slice(27, 36).split(""),
    L: cubeString.slice(36, 45).split(""),
    B: cubeString.slice(45, 54).split("")
  };
  const centers = {
    U: faces.U[4],
    R: faces.R[4],
    F: faces.F[4],
    D: faces.D[4],
    L: faces.L[4],
    B: faces.B[4]
  };
  const requiredColors = new Set(Object.values(centers));
  if (requiredColors.size !== 6) {
    throw new Error("Each cube face must have a different center color.");
  }
  const colorToFace = {
    [centers.U]: "U",
    [centers.R]: "R",
    [centers.F]: "F",
    [centers.D]: "D",
    [centers.L]: "L",
    [centers.B]: "B"
  };
  return [...faces.U, ...faces.R, ...faces.F, ...faces.D, ...faces.L, ...faces.B].map((color) => colorToFace[color]).join("");
}
async function action({
  request
}) {
  try {
    const body = await request.json();
    const cubeString = body.cubeString;
    if (typeof cubeString !== "string") {
      return new Response(JSON.stringify({
        error: "cubeString must be a string"
      }), {
        status: 400,
        headers: {
          "Content-Type": "application/json"
        }
      });
    }
    const normalizedCube = normalizeCube(cubeString);
    console.log("Original cube:", cubeString);
    console.log("Normalized cube:", normalizedCube);
    let cube2;
    try {
      cube2 = Cube.fromString(normalizedCube);
    } catch {
      return new Response(JSON.stringify({
        error: "This is not a physically valid Rubik's Cube state."
      }), {
        status: 400,
        headers: {
          "Content-Type": "application/json"
        }
      });
    }
    if (cube2.isSolved()) {
      return new Response(JSON.stringify({
        solution: "",
        normalizedCube,
        message: "Already solved!"
      }), {
        status: 200,
        headers: {
          "Content-Type": "application/json"
        }
      });
    }
    const solution = cube2.solve().trim().replace(/\s+/g, " ");
    return new Response(JSON.stringify({
      solution,
      normalizedCube,
      message: `Solution: ${solution}`
    }), {
      status: 200,
      headers: {
        "Content-Type": "application/json"
      }
    });
  } catch (error) {
    return new Response(JSON.stringify({
      error: error instanceof Error ? error.message : "Unexpected server error."
    }), {
      status: 500,
      headers: {
        "Content-Type": "application/json"
      }
    });
  }
}
const route3 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  action,
  normalizeCube
}, Symbol.toStringTag, { value: "Module" }));
const colors = {
  white: "#ffffff",
  yellow: "#ffff00",
  red: "#ff0000",
  orange: "#ff8800",
  blue: "#0044ff",
  green: "#00aa00",
  gray: "#666666"
};
function createSolvedCube(size) {
  const stickers = size * size;
  return {
    U: Array(stickers).fill("gray"),
    D: Array(stickers).fill("gray"),
    F: Array(stickers).fill("gray"),
    B: Array(stickers).fill("gray"),
    L: Array(stickers).fill("gray"),
    R: Array(stickers).fill("gray")
  };
}
function countColors(cube2) {
  const counts = {
    white: 0,
    yellow: 0,
    red: 0,
    orange: 0,
    blue: 0,
    green: 0,
    gray: 0
  };
  Object.values(cube2).flat().forEach((color) => {
    counts[color]++;
  });
  return counts;
}
function Sticker({
  position,
  rotation,
  color,
  size,
  onClick
}) {
  return /* @__PURE__ */ jsxs("mesh", {
    position,
    rotation,
    onClick,
    children: [/* @__PURE__ */ jsx("planeGeometry", {
      args: [size, size]
    }), /* @__PURE__ */ jsx("meshStandardMaterial", {
      color: colors[color]
    })]
  });
}
function FaceGrid({
  face,
  cube: cube2,
  update,
  dimension
}) {
  const stickers = [];
  const spacing = dimension === 3 ? 0.31 : 0.235;
  const stickerSize = dimension === 3 ? 0.28 : 0.21;
  const faceSize = spacing * dimension;
  const start = (dimension - 1) / 2;
  for (let row = 0; row < dimension; row++) {
    for (let col = 0; col < dimension; col++) {
      let x = 0;
      let y = 0;
      let z = 0;
      let rotation = [0, 0, 0];
      const a = (col - start) * spacing;
      const b = (start - row) * spacing;
      switch (face) {
        case "F":
          x = a;
          y = b;
          z = faceSize / 2;
          break;
        case "B":
          x = -a;
          y = b;
          z = -faceSize / 2;
          rotation = [0, Math.PI, 0];
          break;
        case "U":
          x = a;
          y = faceSize / 2;
          z = b;
          rotation = [-Math.PI / 2, 0, 0];
          break;
        case "D":
          x = a;
          y = -faceSize / 2;
          z = -b;
          rotation = [Math.PI / 2, 0, 0];
          break;
        case "L":
          x = -faceSize / 2;
          y = b;
          z = -a;
          rotation = [0, -Math.PI / 2, 0];
          break;
        case "R":
          x = faceSize / 2;
          y = b;
          z = a;
          rotation = [0, Math.PI / 2, 0];
          break;
      }
      const index = row * dimension + col;
      stickers.push(/* @__PURE__ */ jsx(Sticker, {
        position: [x, y, z],
        rotation,
        color: cube2[face][index],
        size: stickerSize,
        onClick: () => update(face, index)
      }, `${face}-${row}-${col}`));
    }
  }
  return stickers;
}
function Cube3D({
  cube: cube2,
  update,
  dimension
}) {
  const faces = ["U", "D", "F", "B", "L", "R"];
  return /* @__PURE__ */ jsx("group", {
    children: faces.map((face) => /* @__PURE__ */ jsx(FaceGrid, {
      face,
      cube: cube2,
      update,
      dimension
    }, face))
  });
}
function cubeToString(cube2) {
  const map = {
    white: "W",
    yellow: "Y",
    red: "R",
    orange: "O",
    blue: "B",
    green: "G",
    gray: "X"
  };
  const order = ["U", "R", "F", "D", "L", "B"];
  return order.flatMap((face) => cube2[face]).map((color) => map[color]).join("");
}
const cube = UNSAFE_withComponentProps(function CubePage() {
  const [dimension, setDimension] = useState(3);
  const [cube2, setCube] = useState(createSolvedCube(3));
  const [selected, setSelected] = useState("red");
  const [solution, setSolution] = useState("");
  const [normalizedCube, setNormalizedCube] = useState("");
  const [solving, setSolving] = useState(false);
  const [solveError, setSolveError] = useState("");
  function changeDimension(newDimension) {
    setDimension(newDimension);
    setCube(createSolvedCube(newDimension));
    setSolution("");
    setNormalizedCube("");
    setSolveError("");
  }
  function updateSticker(face, index) {
    setCube((prev) => {
      const oldColor = prev[face][index];
      if (oldColor === selected) {
        return prev;
      }
      const counts = countColors(prev);
      const maxStickers = dimension * dimension;
      if (selected !== "gray" && counts[selected] >= maxStickers) {
        alert(`${selected} already has ${maxStickers} stickers`);
        return prev;
      }
      const newCube = {
        ...prev,
        [face]: prev[face].map((color, i) => i === index ? selected : color)
      };
      return newCube;
    });
  }
  async function solveCube() {
    if (dimension === 4) {
      setSolveError("4x4 solving is not supported by the current solver yet.");
      return;
    }
    const cubeString2 = cubeToString(cube2);
    if (cubeString2.includes("X")) {
      setSolveError("Finish coloring all 54 stickers before solving.");
      return;
    }
    setSolving(true);
    setSolveError("");
    setSolution("");
    setNormalizedCube("");
    try {
      const normalizedCube2 = normalizeCube(cubeString2);
      setNormalizedCube(normalizedCube2);
      const response = await fetch("/api/solve-cube", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          cubeString: cubeString2
        })
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Failed to get cube solution.");
      }
      setSolution(result.solution || "");
    } catch (error) {
      console.error(error);
      setSolveError(error instanceof Error ? error.message : "Failed to get cube solution.");
    } finally {
      setSolving(false);
    }
  }
  const cubeString = cubeToString(cube2);
  const stickerCount = dimension * dimension * 6;
  return /* @__PURE__ */ jsxs("div", {
    style: {
      width: "100vw",
      height: "100vh",
      background: "#111",
      color: "white",
      position: "relative",
      overflow: "hidden"
    },
    children: [/* @__PURE__ */ jsxs(Canvas, {
      camera: {
        position: dimension === 3 ? [2, 2, 3] : [2.5, 2.5, 3.5]
      },
      children: [/* @__PURE__ */ jsx("ambientLight", {
        intensity: 1
      }), /* @__PURE__ */ jsx("pointLight", {
        position: [3, 3, 3],
        intensity: 2
      }), /* @__PURE__ */ jsx(Cube3D, {
        cube: cube2,
        update: updateSticker,
        dimension
      }), /* @__PURE__ */ jsx(OrbitControls, {})]
    }), /* @__PURE__ */ jsxs("div", {
      style: {
        position: "absolute",
        top: 20,
        left: 20,
        background: "#222",
        padding: 15,
        borderRadius: 10,
        width: 280,
        maxHeight: "calc(100vh - 40px)",
        overflowY: "auto"
      },
      children: [/* @__PURE__ */ jsx("h1", {
        style: {
          marginTop: 0
        },
        children: "Cube"
      }), /* @__PURE__ */ jsxs("div", {
        style: {
          display: "flex",
          gap: 8,
          marginBottom: 15
        },
        children: [/* @__PURE__ */ jsx("button", {
          onClick: () => changeDimension(3),
          style: {
            flex: 1,
            padding: 10,
            border: "none",
            borderRadius: 6,
            cursor: "pointer",
            background: dimension === 3 ? "#fff" : "#444",
            color: dimension === 3 ? "#000" : "#fff",
            fontWeight: "bold"
          },
          children: "3×3"
        }), /* @__PURE__ */ jsx("button", {
          onClick: () => changeDimension(4),
          style: {
            flex: 1,
            padding: 10,
            border: "none",
            borderRadius: 6,
            cursor: "pointer",
            background: dimension === 4 ? "#fff" : "#444",
            color: dimension === 4 ? "#000" : "#fff",
            fontWeight: "bold"
          },
          children: "4×4"
        })]
      }), /* @__PURE__ */ jsx("h2", {
        children: "Colors"
      }), /* @__PURE__ */ jsx("div", {
        children: ["white", "yellow", "red", "orange", "blue", "green", "gray"].map((color) => /* @__PURE__ */ jsx("button", {
          onClick: () => setSelected(color),
          style: {
            margin: 5,
            width: 40,
            height: 40,
            background: colors[color],
            border: selected === color ? "4px solid white" : "1px solid black",
            borderRadius: 5,
            cursor: "pointer"
          }
        }, color))
      }), /* @__PURE__ */ jsx("h2", {
        children: "Cube Data"
      }), /* @__PURE__ */ jsx("pre", {
        style: {
          fontSize: 10,
          maxWidth: 250,
          maxHeight: 100,
          overflow: "auto",
          whiteSpace: "pre-wrap",
          wordBreak: "break-all"
        },
        children: cubeString
      }), /* @__PURE__ */ jsxs("div", {
        style: {
          fontSize: 11,
          color: "#aaa",
          marginTop: 5
        },
        children: [dimension, "×", dimension, " cube", " • ", stickerCount, " stickers"]
      }), /* @__PURE__ */ jsx("h2", {
        children: "Normalized Cube"
      }), /* @__PURE__ */ jsx("pre", {
        style: {
          fontSize: 10,
          maxWidth: 250,
          maxHeight: 100,
          overflow: "auto",
          whiteSpace: "pre-wrap",
          wordBreak: "break-all"
        },
        children: normalizedCube || "Not normalized yet"
      }), /* @__PURE__ */ jsx("button", {
        onClick: solveCube,
        disabled: solving || dimension === 4,
        style: {
          marginTop: 10,
          width: "100%",
          padding: 12,
          border: "none",
          borderRadius: 6,
          cursor: solving || dimension === 4 ? "not-allowed" : "pointer",
          background: solving || dimension === 4 ? "#555" : "#fff",
          color: "#000",
          fontWeight: "bold",
          fontSize: 15
        },
        children: dimension === 4 ? "4×4 Solver Unavailable" : solving ? "Solving..." : "Solve Cube"
      }), solution && /* @__PURE__ */ jsxs("div", {
        style: {
          marginTop: 10,
          padding: 10,
          background: "#111",
          borderRadius: 6
        },
        children: [/* @__PURE__ */ jsx("div", {
          style: {
            fontSize: 12,
            color: "#aaa",
            marginBottom: 5
          },
          children: "Solution"
        }), /* @__PURE__ */ jsx("div", {
          style: {
            fontFamily: "monospace",
            fontSize: 16,
            wordBreak: "break-word"
          },
          children: solution
        })]
      }), solveError && /* @__PURE__ */ jsx("div", {
        style: {
          marginTop: 10,
          color: "#ff6666",
          fontSize: 12,
          wordBreak: "break-word"
        },
        children: solveError
      })]
    })]
  });
});
const route2 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: cube
}, Symbol.toStringTag, { value: "Module" }));
const serverManifest = { "entry": { "module": "/assets/entry.client-CQpubVBc.js", "imports": ["/assets/chunk-EPOLDU6W-HkfxiceP.js", "/assets/index-7OC5HNn7.js", "/assets/_commonjsHelpers-CqkleIqs.js"], "css": [] }, "routes": { "root": { "id": "root", "parentId": void 0, "path": "", "index": void 0, "caseSensitive": void 0, "hasAction": false, "hasLoader": false, "hasClientAction": false, "hasClientLoader": false, "hasClientMiddleware": false, "hasErrorBoundary": true, "module": "/assets/root-DV_B7x--.js", "imports": ["/assets/chunk-EPOLDU6W-HkfxiceP.js", "/assets/index-7OC5HNn7.js", "/assets/_commonjsHelpers-CqkleIqs.js"], "css": ["/assets/root-D2daORe2.css"], "clientActionModule": void 0, "clientLoaderModule": void 0, "clientMiddlewareModule": void 0, "hydrateFallbackModule": void 0 }, "welcome/welcome": { "id": "welcome/welcome", "parentId": "root", "path": void 0, "index": true, "caseSensitive": void 0, "hasAction": false, "hasLoader": false, "hasClientAction": false, "hasClientLoader": false, "hasClientMiddleware": false, "hasErrorBoundary": false, "module": "/assets/welcome-ftu_VNDv.js", "imports": ["/assets/chunk-EPOLDU6W-HkfxiceP.js", "/assets/_commonjsHelpers-CqkleIqs.js"], "css": [], "clientActionModule": void 0, "clientLoaderModule": void 0, "clientMiddlewareModule": void 0, "hydrateFallbackModule": void 0 }, "routes/cube": { "id": "routes/cube", "parentId": "root", "path": "cube", "index": void 0, "caseSensitive": void 0, "hasAction": false, "hasLoader": false, "hasClientAction": false, "hasClientLoader": false, "hasClientMiddleware": false, "hasErrorBoundary": false, "module": "/assets/cube-DKuqeOKD.js", "imports": ["/assets/chunk-EPOLDU6W-HkfxiceP.js", "/assets/_commonjsHelpers-CqkleIqs.js", "/assets/index-7OC5HNn7.js", "/assets/api.solve-cube-DlQyL4qM.js"], "css": [], "clientActionModule": void 0, "clientLoaderModule": void 0, "clientMiddlewareModule": void 0, "hydrateFallbackModule": void 0 }, "routes/api.solve-cube": { "id": "routes/api.solve-cube", "parentId": "root", "path": "api/solve-cube", "index": void 0, "caseSensitive": void 0, "hasAction": true, "hasLoader": false, "hasClientAction": false, "hasClientLoader": false, "hasClientMiddleware": false, "hasErrorBoundary": false, "module": "/assets/api.solve-cube-DlQyL4qM.js", "imports": ["/assets/_commonjsHelpers-CqkleIqs.js"], "css": [], "clientActionModule": void 0, "clientLoaderModule": void 0, "clientMiddlewareModule": void 0, "hydrateFallbackModule": void 0 } }, "url": "/assets/manifest-8f1869ea.js", "version": "8f1869ea", "sri": void 0 };
const assetsBuildDirectory = "build\\client";
const basename = "/";
const future = { "unstable_optimizeDeps": false, "unstable_subResourceIntegrity": false, "unstable_trailingSlashAwareDataRequests": false, "v8_middleware": false, "v8_splitRouteModules": false, "v8_viteEnvironmentApi": false };
const ssr = true;
const isSpaMode = false;
const prerender = [];
const routeDiscovery = { "mode": "lazy", "manifestPath": "/__manifest" };
const publicPath = "/";
const entry = { module: entryServer };
const routes = {
  "root": {
    id: "root",
    parentId: void 0,
    path: "",
    index: void 0,
    caseSensitive: void 0,
    module: route0
  },
  "welcome/welcome": {
    id: "welcome/welcome",
    parentId: "root",
    path: void 0,
    index: true,
    caseSensitive: void 0,
    module: route1
  },
  "routes/cube": {
    id: "routes/cube",
    parentId: "root",
    path: "cube",
    index: void 0,
    caseSensitive: void 0,
    module: route2
  },
  "routes/api.solve-cube": {
    id: "routes/api.solve-cube",
    parentId: "root",
    path: "api/solve-cube",
    index: void 0,
    caseSensitive: void 0,
    module: route3
  }
};
const allowedActionOrigins = false;
export {
  allowedActionOrigins,
  serverManifest as assets,
  assetsBuildDirectory,
  basename,
  entry,
  future,
  isSpaMode,
  prerender,
  publicPath,
  routeDiscovery,
  routes,
  ssr
};
