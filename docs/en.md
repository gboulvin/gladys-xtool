# xTool

Monitor your xTool laser engraver from Gladys, over your home network only (no cloud, no account).

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **xTool** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in:

- **Engraver address**: IP address or host name of the engraver (see your router or the xTool app). Give it a fixed address in your router.
- **Model family**: _D series_ (D1, D1 Pro) or _Newer models_ (M1, F1, P2, S1). It selects the local port that is read (8080 or 8087).
- **Refresh interval**: how often the status is read (10 s to 1 h, 30 s by default).

Use **Test the connection** to check that the engraver answers. The engraver must be powered on and on the same network as Gladys.

## Usage

Add the **xTool laser engraver** device from the discovery tab. It has three features: _Connected_, _Job in progress_ and _Status_ (text).

## Scenes and dashboards

- **Triggers**: _Job started_, _Job finished_, _Machine error_ and _Engraver offline_. Each one gives the `status` variable.
- **Action**: _Read the engraver status_ returns `status`, `working` and `online` for the next actions of the scene. It fires no trigger.
- **Widget**: _Laser engraver_ shows the status and the address, with a refresh button.

## Limits

The local status answer of xTool engravers is not officially documented: the integration reads it tolerantly and shows _unknown_ for a value it does not recognise. Please report your model and what you see in an issue.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-xtool/issues).
