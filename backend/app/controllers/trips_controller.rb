# frozen_string_literal: true

class TripsController < ApplicationController
  def generate
    api_key = ENV["OPENAI_API_KEY"]
    unless api_key.present?
      return render json: { error: "OPENAI_API_KEY is not configured" }, status: :unprocessable_entity
    end

    prompt_id = ENV.fetch("OPENAI_PROMPT_ID", "pmpt_69a4beaf1b5481979d581557cdf21bd90bcf6848a0c310a9")
    prompt_version = ENV.fetch("OPENAI_PROMPT_VERSION", "6")

    client = OpenAI::Client.new(api_key: api_key)
    response = client.responses.create(
      prompt: {
        id: prompt_id,
        version: prompt_version,
        variables: build_variables(trip_params)
      }
    )
    output = response.respond_to?(:output_text) ? response.output_text : nil
    output ||= response.respond_to?(:output) ? extract_text_from_output(response.output) : ""
    trip_text = output.to_s
    render json: { trip: parse_trip_for_card(trip_text.to_s) }, status: :ok
  rescue StandardError => e
    render json: { error: "OpenAI request failed: #{e.message}" }, status: :unprocessable_entity
  end

  private

  def build_variables(params)
    {
      number_of_days: params[:number_of_days].presence || "any",
      type_of_trip: params[:type_of_trip].presence || "any",
      type_of_weather: params[:type_of_weather].presence || "any",
      location: params[:location].presence || "anywhere"
    }
  end

  def extract_text_from_output(output)
    return nil unless output.is_a?(Array)
    output.flat_map do |item|
      next [] unless item.is_a?(Hash)
      content = item[:content] || item["content"]
      next [] unless content.is_a?(Array)
      content.filter_map do |c|
        (c[:text] || c["text"]) if (c[:type] || c["type"]) == "output_text"
      end
    end.join
  end

  def parse_trip_for_card(raw_text)
    # Return structured object for frontend card; parse JSON if prompt returns it
    parsed = begin
      JSON.parse(raw_text, symbolize_names: true) if raw_text.present?
    rescue JSON::ParserError
      nil
    end
    parsed.is_a?(Hash) ? parsed : { content: raw_text }
  end

  def trip_params
    source = params[:trip].present? ? params.require(:trip) : params
    source.permit(:number_of_days, :type_of_trip, :type_of_weather, :location)
  end
end
